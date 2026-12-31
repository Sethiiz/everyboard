import { invoke } from '@tauri-apps/api/core'

export interface BoardInfo { name: string; modified: number }
export interface Storage {
  getVault(): Promise<string | null>
  pickVault(): Promise<string | null>
  list(): Promise<BoardInfo[]>
  read(name: string): Promise<[string, number]>
  write(name: string, content: string, expected: number | null): Promise<number>
  rename(from: string, to: string): Promise<void>
  trash(name: string): Promise<void>
  writeAsset(data: string, ext: string): Promise<string>
  readAsset(name: string): Promise<string>
  exportPng(name: string, data: string): Promise<boolean>
  clipboardImage(): Promise<string | null>
}

const disk: Storage = {
  getVault: () => invoke('get_vault'),
  pickVault: () => invoke('pick_vault'),
  list: () => invoke('list_boards'),
  read: name => invoke('read_board', { name }),
  write: (name, content, expected) => invoke('write_board', { name, content, expected }),
  rename: (from, to) => invoke('rename_board', { from, to }),
  trash: name => invoke('trash_board', { name }),
  writeAsset: (data, ext) => invoke('write_asset', { data, ext }),
  readAsset: name => invoke('read_asset', { name }),
  exportPng: (name, data) => invoke('export_png', { name, data }),
  clipboardImage: () => invoke('clipboard_image'),
}

/** Só para `pnpm dev` no navegador: guarda no localStorage. */
const K = 'lousa:b:'
const get = (n: string) => JSON.parse(localStorage.getItem(K + n) ?? 'null') as [string, number] | null
const browser: Storage = {
  getVault: async () => 'navegador (só para desenvolvimento)',
  pickVault: async () => null,
  list: async () => Object.keys(localStorage).filter(k => k.startsWith(K))
    .map(k => ({ name: k.slice(K.length), modified: get(k.slice(K.length))![1] })).sort((a, b) => b.modified - a.modified),
  read: async n => { const v = get(n); if (!v) throw 'Quadro não encontrado'; return v },
  write: async (n, c, e) => {
    const v = get(n)
    if (v && e === null) throw 'exists'
    if (v && v[1] !== e) throw 'conflict'
    const t = Date.now(); localStorage.setItem(K + n, JSON.stringify([c, t])); return t
  },
  rename: async (a, b) => {
    if (get(b)) throw 'Já existe um quadro com esse nome'
    localStorage.setItem(K + b, localStorage.getItem(K + a)!); localStorage.removeItem(K + a)
  },
  trash: async n => localStorage.removeItem(K + n),
  writeAsset: async (d, ext) => { const n = `${crypto.randomUUID().slice(0, 12)}.${ext}`; localStorage.setItem('lousa:a:' + n, d); return n },
  readAsset: async n => localStorage.getItem('lousa:a:' + n) ?? Promise.reject('Imagem não encontrada'),
  exportPng: async (n, d) => { const a = document.createElement('a'); a.href = 'data:image/png;base64,' + d; a.download = n + '.png'; a.click(); return true },
  clipboardImage: async () => null,
}

export const isTauri = '__TAURI_INTERNALS__' in window
export const storage = isTauri ? disk : browser
