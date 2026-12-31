export function context2d(cv = document.createElement('canvas')) {
  const c = cv.getContext('2d')
  if (!c) throw new Error('Canvas 2D indisponível')
  return c
}
