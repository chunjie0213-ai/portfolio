#!/usr/bin/env python3
"""
Cut the avatar poses out of their navy studio backdrop (offline, deterministic, no downloads).

Input : public/avatar/avatar-<pose>.jpeg   (1024², all pixel-aligned, same backdrop)
Output: public/avatar/cut/<pose>.webp      (RGBA, clean edges, no backdrop fringe)
        public/avatar/cut/<pose>-depth.png (256², soft dome depth for 2.5D parallax)

Why not a colour key: the hair, pupils, watch and mug are as dark as the navy backdrop, so any
"distance from the backdrop colour" key punches holes in them (v1 did). Pipeline instead:
1. Backdrop model (2D, captures the floor light) → seed labels:
   sure-background along the border, sure-foreground in the solid core of the figure.
2. OpenCV GrabCut: colour models for figure and backdrop + spatial smoothness. Dark hair joins
   the figure because it is connected to the face and differs in texture from the flat backdrop.
3. Keep the figure and anything it holds; drop the baked floating cubes/particles (the 3D world
   draws its own). The wireframe pose keeps its debris.
4. Guided-filter refinement (He et al.) turns the hard mask into a soft alpha that follows the
   image's own edges, then a tight clamp keeps the interior fully opaque.
5. Edge colour comes from the figure's own interior (inpainted outward), never from pixels mixed
   with the backdrop, so there is no navy fringe on light backgrounds.

Usage: python3 -I scripts/make-cutouts.py [pose ...]
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "avatar"
OUT = SRC / "cut"
POSES = ["idle", "wireframe", "welcome", "thinking", "presenting", "celebrate", "headphones", "coffee", "surprised"]
MARGIN = 44


def backdrop_rows(img: np.ndarray) -> np.ndarray:
    h, w, _ = img.shape
    edges = np.concatenate([img[:, :MARGIN], img[:, w - MARGIN:]], axis=1)
    rows = ndimage.gaussian_filter1d(np.median(edges, axis=1), sigma=6, axis=0)
    return np.repeat(rows[:, None, :], w, axis=1)


def backdrop_2d(img: np.ndarray, fg_guess: np.ndarray) -> np.ndarray:
    w = (~ndimage.binary_dilation(fg_guess, iterations=18)).astype(np.float32)
    num = np.stack([ndimage.gaussian_filter(img[..., c] * w, sigma=28) for c in range(3)], axis=-1)
    den = ndimage.gaussian_filter(w, sigma=28)[..., None]
    return np.where(den > 1e-3, num / np.maximum(den, 1e-3), backdrop_rows(img))


def distance(img: np.ndarray, bg: np.ndarray) -> np.ndarray:
    return ndimage.median_filter(np.sqrt(((img - bg) ** 2).sum(axis=2)), size=3)


def guided_filter(guide: np.ndarray, src: np.ndarray, r: int, eps: float) -> np.ndarray:
    """Grey-guide guided filter (He, Sun, Tang 2010) with box filters."""
    k = (2 * r + 1, 2 * r + 1)
    mean = lambda x: cv2.blur(x, k)
    mi, mp = mean(guide), mean(src)
    cov = mean(guide * src) - mi * mp
    var = mean(guide * guide) - mi * mi
    a = cov / (var + eps)
    b = mp - a * mi
    return mean(a) * guide + mean(b)


def keep_figure(mask: np.ndarray) -> np.ndarray:
    labels, n = ndimage.label(mask)
    if n == 0:
        return mask
    sizes = ndimage.sum(np.ones_like(mask, dtype=np.float32), labels, range(1, n + 1))
    main = labels == (int(np.argmax(sizes)) + 1)
    near = ndimage.binary_dilation(main, iterations=10)
    keep_ids = np.unique(labels[near & (labels > 0)])
    return np.isin(labels, keep_ids)


def cut(pose: str) -> None:
    img8 = np.asarray(Image.open(SRC / f"avatar-{pose}.jpeg").convert("RGB"))
    img = img8.astype(np.float32)
    h, w, _ = img.shape

    rough = distance(img, backdrop_rows(img)) > 14
    bg = backdrop_2d(img, rough)
    dist = distance(img, bg)

    # Seed labels for GrabCut.
    # No hole filling here: real gaps (between the legs, under an arm) must stay backdrop.
    strong = dist > 26
    core = ndimage.binary_closing(strong, iterations=3)
    core = keep_figure(core) if pose != "wireframe" else core
    sure_fg = ndimage.binary_erosion(core, iterations=8)
    # Strict backdrop threshold only in the lower body (gaps between legs/arms); the hair carries
    # a blue rim light close to the navy, so the head region uses a gentle threshold.
    rows = np.arange(h)[:, None] / h
    near_bg = np.where(rows > 0.45, dist < 12, dist < 6)
    border = np.zeros_like(near_bg)
    border[:12, :] = border[-12:, :] = border[:, :12] = border[:, -12:] = True
    gc = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
    gc[core] = cv2.GC_PR_FGD
    gc[near_bg & ~core] = cv2.GC_BGD
    gc[border] = cv2.GC_BGD
    gc[sure_fg] = cv2.GC_FGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    bgr = cv2.cvtColor(img8, cv2.COLOR_RGB2BGR)
    cv2.grabCut(bgr, gc, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    hard = (gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)
    # Backdrop trapped between body parts (under an arm, between headphone rings) is backdrop:
    # below the hairline, any pixel this close to the navy is cleared.
    hard &= ~((dist < 11) & (rows > 0.40))
    # Backdrop in shadow (e.g. a strip between arm and torso) is darker than the open backdrop,
    # so distance alone misses it. It is still blue and dark; skin shadow is warm, hair neutral.
    blueness = img[..., 2] - (img[..., 0] + img[..., 1]) / 2
    navy = (blueness > 10) & (img.mean(axis=2) < 70) & (rows > 0.40) & (rows < 0.82)
    hard &= ~navy

    # Small glow particles that happen to touch the figure (baked sparkles) are not props.
    if pose != "wireframe":
        r, g, b = img[..., 0], img[..., 1], img[..., 2]
        glow = (b > 150) & (g > 140) & (r < 140) & (b - r > 60)
        lab, nl = ndimage.label(ndimage.binary_dilation(glow, iterations=2))
        if nl:
            sz = ndimage.sum(np.ones((h, w), np.float32), lab, range(1, nl + 1))
            small = np.isin(lab, [i + 1 for i in range(nl) if sz[i] < 700])
            hard &= ~ndimage.binary_dilation(small, iterations=2)

    # Clean: fill enclosed holes (dark hair strands, pupils), keep the figure + held props.
    hard = ndimage.binary_opening(hard, iterations=1)
    if pose != "wireframe":
        hard = keep_figure(hard)
    filled = ndimage.binary_fill_holes(hard)
    holes, n = ndimage.label(filled & ~hard)
    if n:
        sizes = ndimage.sum(np.ones((h, w), np.float32), holes, range(1, n + 1))
        hole_mean = ndimage.mean(dist, holes, range(1, n + 1))
        # Fill small holes (glints, pupils, hair strands) and holes that clearly differ from the
        # backdrop; leave real gaps transparent (between the legs, between arm and body).
        fill_ids = [i + 1 for i in range(n) if sizes[i] < 1200 or hole_mean[i] > 24]
        hard = hard | np.isin(holes, fill_ids)

    # Soft alpha that follows image edges, interior clamped opaque, exterior clamped clear.
    grey = cv2.cvtColor(img8, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255.0
    alpha = guided_filter(grey, hard.astype(np.float32), r=3, eps=2e-4)
    alpha = np.clip((alpha - 0.08) / 0.84, 0.0, 1.0)
    inner = ndimage.binary_erosion(hard, iterations=2)
    outer = ndimage.binary_dilation(hard, iterations=3)
    alpha[inner] = 1.0
    alpha[~outer] = 0.0
    if pose == "wireframe":
        # Glowing debris: keep its own soft glow strength.
        glow = np.clip((dist - 9) / 15, 0, 1) * (~core)
        alpha = np.maximum(alpha, glow * (img.mean(axis=2) > bg.mean(axis=2)))

    # Edge colour: figure's own interior pushed outward (no backdrop mixed in).
    edge = (alpha < 0.98) & outer
    rgb = img8.copy()
    if edge.any():
        known = ~edge & (alpha >= 0.98)
        inpaint_mask = (~known).astype(np.uint8) * 255
        filled_rgb = cv2.inpaint(cv2.cvtColor(img8, cv2.COLOR_RGB2BGR), inpaint_mask, 4, cv2.INPAINT_TELEA)
        filled_rgb = cv2.cvtColor(filled_rgb, cv2.COLOR_BGR2RGB)
        mix = np.clip((0.98 - alpha) / 0.5, 0, 1)[..., None] * edge[..., None]
        rgb = (img8 * (1 - mix) + filled_rgb * mix).astype(np.uint8)
    if pose == "wireframe":
        # Debris glow: un-mix the backdrop so it reads as light, not as dark specks.
        a = np.maximum(alpha, 1e-3)[..., None]
        unmix = np.clip((img - (1 - a) * bg) / a, 0, 255)
        g = ((alpha < 0.98) & ~outer)[..., None]
        rgb = np.where(g, unmix, rgb).astype(np.uint8)

    rgba = np.dstack([rgb, (alpha * 255).round().astype(np.uint8)])
    OUT.mkdir(exist_ok=True)
    out = OUT / f"{pose}.webp"
    Image.fromarray(rgba, "RGBA").save(out, "WEBP", quality=88, method=6, alpha_quality=95)

    edt = ndimage.distance_transform_edt(alpha > 0.5)
    depth = np.sqrt(edt / max(edt.max(), 1.0))
    depth = ndimage.gaussian_filter(depth, sigma=10)
    depth = (depth / max(depth.max(), 1e-6) * 255).astype(np.uint8)
    Image.fromarray(depth, "L").resize((256, 256), Image.BILINEAR).save(OUT / f"{pose}-depth.png", optimize=True)
    print(f"{pose:11s} {out.stat().st_size / 1024:6.1f} KB  coverage {alpha.mean():.3f}")


if __name__ == "__main__":
    for p in sys.argv[1:] or POSES:
        cut(p)
