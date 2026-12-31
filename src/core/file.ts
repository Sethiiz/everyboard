import type { Background, BoardFile, Item } from './types'
import { isBackground, isItem, knownType } from './validate'

export function serialize(items: Item[], background: Background) {
  const body = items.map(i => `    ${JSON.stringify(i)}`).join(',\n')
  return `{\n  "app": "lousa",\n  "version": 1,\n  "background": "${background}",\n  "items": [\n${body}\n  ]\n}\n`
}

export function parse(s: string): BoardFile {
  let f: BoardFile
  try {
    f = JSON.parse(s)
  } catch {
    throw new Error('O arquivo não é um JSON válido. Ele não foi alterado.')
  }
  if (f?.app !== 'lousa' || !Array.isArray(f.items))
    throw new Error('Este arquivo não é um quadro do Everyboard.')
  if (f.version !== 1) throw new Error('Este quadro foi criado por uma versão mais nova do Everyboard.')
  if (!f.items.every(knownType)) throw new Error('O quadro tem itens que esta versão não conhece.')
  const bad = f.items.findIndex(i => !isItem(i))
  if (bad >= 0)
    throw new Error(`O item ${bad + 1} do quadro tem dados inválidos. O arquivo não foi alterado.`)
  return { ...f, background: isBackground(f.background) ? f.background : 'dots' }
}
