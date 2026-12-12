export const width = 4,
  depth = 3,
  levels = 6,
  cell = 3.6,
  storey = 3.4
export const size = width * depth * levels
export const vaultIndex = size - width + 2
export function position(index: number) {
  const floor = Math.floor(index / (width * depth))
  return {
    x: ((index % width) - 1.5) * cell,
    y: (floor + 0.5) * storey,
    z: ((Math.floor(index / width) % depth) - 1) * cell,
  }
}
export class Hotel {
  active = new Set(Array.from({ length: size }, (_, i) => i))
  get open() {
    return !this.active.has(vaultIndex)
  }
  hit(x: number, y: number, z: number) {
    const broken: number[] = []
    const detach = (i: number) => {
      this.active.delete(i)
      broken.push(i)
    }
    for (const i of this.active) {
      const p = position(i)
      if (Math.hypot(p.x - x, p.y - y, p.z - z) <= 4.95) detach(i)
    }
    // Each floor can bridge a single gap if two neighbors carry it.
    const grounded = new Set([...this.active].filter((i) => i < width * depth))
    for (let floor = 1; floor < levels; floor++) {
      const start = floor * width * depth,
        end = start + width * depth
      for (let i = start; i < end; i++) {
        if (!this.active.has(i)) continue
        if (grounded.has(i - width * depth)) {
          grounded.add(i)
          continue
        }
        const supported = [i - 1, i + 1, i - width, i + width].filter(
          (j) =>
            j >= start &&
            j < end &&
            Math.abs((j % width) - (i % width)) <= 1 &&
            this.active.has(j) &&
            grounded.has(j - width * depth),
        )
        if (supported.length < 2) detach(i)
      }
    }
    return broken
  }
}
