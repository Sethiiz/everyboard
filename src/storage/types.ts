export interface BoardInfo {
  name: string
  modified: number
}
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
