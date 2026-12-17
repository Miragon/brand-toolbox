/** Smooth 0 to 1 while `value` moves from `from` to `to`, flat at both ends. */
export function ease(from: number, to: number, value: number) {
  const k = Math.min(Math.max((value - from) / (to - from), 0), 1)
  return k * k * k * (k * (k * 6 - 15) + 10)
}
