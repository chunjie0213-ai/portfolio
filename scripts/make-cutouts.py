#!/usr/bin/env python3
"""
Cut the avatar poses out of their navy studio backdrop (offline, deterministic).

Input : public/avatar/avatar-<pose>.jpeg   (1024², all pixel-aligned, same backdrop)
Output: public/avatar/cut/<pose>.webp      (RGBA, colour-decontaminated edges)
        public/avatar/cut/<pose>-depth.png (256², soft dome depth for 2.5D parallax)

Method (no ML, no downloads):
1. Model the backdrop per row from the clean left/right margins (it is a vertical gradient).
2. Foreground strength = colour distance to that model (hair is darker than the backdrop,
   so it is foreground too, which a plain luma key would miss).
3. Soft alpha from the distance, small enclosed holes filled, specks removed.
4. Un-mix the backdrop from semi-transparent pixels so edges carry no navy fringe.

Usage: python3 -I scripts/make-cutouts.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "avatar"
OUT = SRC / "cut"
POSES = ["idle", "wireframe", "welcome", "thinking", "presenting", "celebrate", "headphones", "coffee", "surprised"]

LOW, HIGH = 9.0, 24.0  # distance (0-255 sRGB) mapped to alpha 0 → 1
MARGIN = 44


def backdrop_model(img: np.ndarray) -> np.ndarray:
    h, w, _ = img.shape
    edges = np.concatenate([img[:, :MARGIN], img[:, w - MARGIN :]], axis=1)
    rows = np.median(edges, axis=1)  # (h, 3)
    rows = ndimage.gaussian_filter1d(rows, sigma=6, axis=0)
    return np.repeat(rows[:, None, :], w, axis=1)


def backdrop_2d(img: np.ndarray, fg_guess: np.ndarray) -> np.ndarray:
    """Smooth 2D backdrop (captures the radial floor light) by normalised convolution
    over pixels that are not foreground."""
    w = (~ndimage.binary_dilation(fg_guess, iterations=18)).astype(np.float32)
    num = np.stack([ndimage.gaussian_filter(img[..., c] * w, sigma=28) for c in range(3)], axis=-1)
    den = ndimage.gaussian_filter(w, sigma=28)[..., None]
    return np.where(den > 1e-3, num / np.maximum(den, 1e-3), backdrop_model(img))


def distance(img: np.ndarray, bg: np.ndarray) -> np.ndarray:
    d = np.sqrt(((img - bg) ** 2).sum(axis=2))
    return ndimage.median_filter(d, size=3)  # JPEG noise


def cut(pose: str) -> None:
    img = np.asarray(Image.open(SRC / f"avatar-{pose}.jpeg").convert("RGB"), dtype=np.float32)
    rough = distance(img, backdrop_model(img)) > 14
    bg = backdrop_2d(img, rough)
    dist = distance(img, bg)

    alpha = np.clip((dist - LOW) / (HIGH - LOW), 0.0, 1.0)

    solid = alpha > 0.5
    # Fill only small enclosed holes (specular glints, lens reflections); keep real gaps
    # such as the space between the legs transparent.
    holes = ndimage.binary_fill_holes(solid) & ~solid
    labels, n = ndimage.label(holes)
    if n:
        sizes = ndimage.sum(holes, labels, range(1, n + 1))
        small = np.isin(labels, np.where(sizes < 900)[0] + 1)
        alpha[small] = 1.0
    # Drop isolated specks (JPEG blocks) but keep the baked glow particles, which are bright.
    labels, n = ndimage.label(alpha > 0.15)
    if n:
        sizes = ndimage.sum(np.ones_like(alpha), labels, range(1, n + 1))
        peak = ndimage.maximum(dist, labels, range(1, n + 1))
        drop = np.where((sizes < 40) & (peak < 60))[0] + 1
        alpha[np.isin(labels, drop)] = 0.0

    if pose != "wireframe":
        # Keep the figure (largest component) and anything touching it (props held in hand);
        # drop the baked floating cubes/particles: the 3D world draws its own.
        labels, n = ndimage.label(alpha > 0.35)
        if n:
            sizes = ndimage.sum(np.ones_like(alpha), labels, range(1, n + 1))
            main = labels == (int(np.argmax(sizes)) + 1)
            near = ndimage.binary_dilation(main, iterations=10)
            keep = np.isin(labels, np.unique(labels[near & (labels > 0)]))
            region = ndimage.binary_dilation(keep, iterations=4)
            alpha = np.where(region, alpha, 0.0)

    alpha = ndimage.gaussian_filter(alpha, sigma=0.7)
    a = alpha[..., None]
    # Colour decontamination: observed = a*fg + (1-a)*bg  →  fg = (observed - (1-a)*bg) / a
    fg = np.where(a > 0.02, (img - (1 - a) * bg) / np.maximum(a, 0.02), img)
    fg = np.clip(fg, 0, 255)

    rgba = np.dstack([fg, alpha * 255]).round().astype(np.uint8)
    OUT.mkdir(exist_ok=True)
    out = OUT / f"{pose}.webp"
    Image.fromarray(rgba, "RGBA").save(out, "WEBP", quality=86, method=6, alpha_quality=90)
    # Depth (for 2.5D parallax): a soft dome from the silhouette's distance field.
    edt = ndimage.distance_transform_edt(alpha > 0.5)
    depth = np.sqrt(edt / max(edt.max(), 1.0))
    depth = ndimage.gaussian_filter(depth, sigma=10)
    depth = (depth / max(depth.max(), 1e-6) * 255).astype(np.uint8)
    dimg = Image.fromarray(depth, "L").resize((256, 256), Image.BILINEAR)
    dimg.save(OUT / f"{pose}-depth.png", optimize=True)
    print(f"{pose:11s} {out.stat().st_size / 1024:6.1f} KB  coverage {alpha.mean():.3f}")


if __name__ == "__main__":
    for p in POSES:
        cut(p)
