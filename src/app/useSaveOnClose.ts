import { type RefObject, useEffect } from 'react'
import { endEdit } from '../actions/edit'
import type { Board } from '../core/board'
import { isTauri } from '../storage'

export function useSaveOnClose(current: RefObject<Board | null>) {
  useEffect(() => {
    if (!isTauri) return
    let warned = false
    const un = import('@tauri-apps/api/window').then(({ getCurrentWindow }) => {
      const w = getCurrentWindow()
      return w.onCloseRequested(async e => {
        const b = current.current
        if (b) {
          e.preventDefault()
          endEdit(b)
          await b.flush()
          if (b.saveState === 'error' && !warned) {
            warned = true
            b.notice += ' Feche de novo para sair sem salvar.'
            return b.emit()
          }
        }
        await w.destroy()
      })
    })
    return () => {
      un.then(f => f())
    }
  }, [current])
}
