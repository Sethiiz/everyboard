import type { Background, BoardFile, Item } from './types'

const TYPES = ['stroke', 'note', 'text', 'shape', 'image', 'line']

/** Um item por linha, para o diff do Git ficar legível. */
export function serialize(items: Item[], background: Background) {
  const body = items.map(i => '    ' + JSON.stringify(i)).join(',\n')
  return `{\n  "app": "lousa",\n  "version": 1,\n  "background": "${background}",\n  "items": [\n${body}\n  ]\n}\n`
}

export function parse(s: string): BoardFile {
  let f: BoardFile
  try { f = JSON.parse(s) } catch { throw new Error('O arquivo não é um JSON válido. Ele não foi alterado.') }
  if (f?.app !== 'lousa' || !Array.isArray(f.items)) throw new Error('Este arquivo não é um quadro do Everyboard.')
  if (f.version !== 1) throw new Error('Este quadro foi criado por uma versão mais nova do Everyboard.')
  if (f.items.some(i => !i?.id || !TYPES.includes(i.type))) throw new Error('O quadro tem itens que esta versão não conhece.')
  return f
}
