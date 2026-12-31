import type { Storage } from './types'

const K = 'lousa:b:'
const get = (n: string) => JSON.parse(localStorage.getItem(K + n) ?? 'null') as [string, number] | null
export const browser: Storage = {
  getVault: async () => 'navegador (só para desenvolvimento)',
  pickVault: async () => null,
  list: async () =>
    Object.keys(localStorage)
      .filter(k => k.startsWith(K))
      .map(k => ({ name: k.slice(K.length), modified: get(k.slice(K.length))?.[1] ?? 0 }))
      .sort((a, b) => b.modified - a.modified),
  read: async n => {
    const v = get(n)
    if (!v) throw 'Quadro não encontrado'
    return v
  },
  write: async (n, c, e) => {
    const v = get(n)
    if (v && e === null) throw 'exists'
    if (v && v[1] !== e) throw 'conflict'
    const t = Date.now()
    localStorage.setItem(K + n, JSON.stringify([c, t]))
    return t
  },
  rename: async (a, b) => {
    if (get(b)) throw 'Já existe um quadro com esse nome'
    const v = localStorage.getItem(K + a)
    if (v === null) throw 'Quadro não encontrado'
    localStorage.setItem(K + b, v)
    localStorage.removeItem(K + a)
  },
  trash: async n => localStorage.removeItem(K + n),
  writeAsset: async (d, ext) => {
    const n = `${crypto.randomUUID().slice(0, 12)}.${ext}`
    localStorage.setItem(`lousa:a:${n}`, d)
    return n
  },
  readAsset: async n => localStorage.getItem(`lousa:a:${n}`) ?? Promise.reject('Imagem não encontrada'),
  exportPng: async (n, d) => {
    const a = document.createElement('a')
    a.href = `data:image/png;base64,${d}`
    a.download = `${n}.png`
    a.click()
    return true
  },
  clipboardImage: async () => null,
}
