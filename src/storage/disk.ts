import { invoke } from '@tauri-apps/api/core'
import type { Storage } from './types'

export const disk: Storage = {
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
