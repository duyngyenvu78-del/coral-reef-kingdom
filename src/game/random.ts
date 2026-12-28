/** mulberry32. */
export function mulberry(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}

export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    const [value, next] = mulberry(state);
    state = next;
    return value;
  };
}
