import * as THREE from 'three';

/**
 * Small LRU texture cache. Textures beyond `capacity` are disposed (GPU memory freed).
 * Avatar poses are 1024² (~4 MB VRAM each without mipmaps), so capacity matters on iOS.
 */
export class TextureCache {
  private entries = new Map<string, Promise<THREE.Texture>>();
  private resolved = new Map<string, THREE.Texture>();
  private order: string[] = [];
  private loader = new THREE.TextureLoader();
  private renderer: THREE.WebGLRenderer | null = null;
  private pinned: Set<string>;
  private readonly capacity: number;

  constructor(capacity: number, pinned: string[] = []) {
    this.capacity = capacity;
    this.pinned = new Set(pinned);
  }

  attach(renderer: THREE.WebGLRenderer): void {
    this.renderer = renderer;
  }

  get(url: string): THREE.Texture | null {
    return this.resolved.get(url) ?? null;
  }

  /** `linear`: data textures (depth maps) are not colour and must not be sRGB-decoded. */
  load(url: string, opts: { linear?: boolean } = {}): Promise<THREE.Texture> {
    const existing = this.entries.get(url);
    if (existing) {
      this.touch(url);
      return existing;
    }
    const p = new Promise<THREE.Texture>((resolve, reject) => {
      this.loader.load(
        url,
        (tex) => {
          tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
          tex.generateMipmaps = false;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.anisotropy = 1;
          // Upload now (off the transition frame) so a crossfade never hitches.
          this.renderer?.initTexture(tex);
          this.resolved.set(url, tex);
          resolve(tex);
        },
        undefined,
        (err) => {
          this.entries.delete(url);
          reject(err);
        }
      );
    });
    this.entries.set(url, p);
    this.touch(url);
    this.evict();
    return p;
  }

  private touch(url: string): void {
    this.order = this.order.filter((u) => u !== url);
    this.order.push(url);
  }

  private evict(): void {
    while (this.order.length > this.capacity) {
      const victim = this.order.find((u) => !this.pinned.has(u));
      if (!victim) return;
      this.order = this.order.filter((u) => u !== victim);
      this.resolved.get(victim)?.dispose();
      this.resolved.delete(victim);
      this.entries.delete(victim);
    }
  }

  get size(): number {
    return this.resolved.size;
  }

  disposeAll(): void {
    this.resolved.forEach((t) => t.dispose());
    this.resolved.clear();
    this.entries.clear();
    this.order = [];
  }
}
