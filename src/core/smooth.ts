const KEY = 'lousa:smooth'
const clean = (v: number) => (Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 0)

export const loadSmooth = () => clean(Number(localStorage.getItem(KEY)))
export function saveSmooth(v: number) {
  const n = clean(v)
  localStorage.setItem(KEY, String(n))
  return n
}
