const num = new Intl.NumberFormat('pt-BR', { maximumSignificantDigits: 3 })
export function percent(z: number) {
  const p = z * 100
  if (p >= 10 && p < 99999.5) return `${Math.round(p)}%`
  if (p >= 0.01 && p < 10) return `${num.format(p)}%`
  const e = Math.floor(Math.log10(p))
  return `${(p / 10 ** e).toFixed(1).replace('.', ',')}×10${[...String(e)].map(c => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]).join('')}%`
}
