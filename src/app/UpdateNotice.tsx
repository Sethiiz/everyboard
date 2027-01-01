import { invoke } from '@tauri-apps/api/core'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { endEdit } from '../actions/edit'
import type { Board } from '../core/board'
import { isTauri } from '../storage'
import { watchUpdates } from './updates'

async function saveBoard(b: Board | null) {
  if (!b) return
  endEdit(b)
  await b.flush()
  if (b.saveState === 'error') throw new Error('o quadro não pôde ser salvo')
}

export function UpdateNotice({ current }: { current: RefObject<Board | null> }) {
  const [version, setVersion] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dismissed = useRef('')

  useEffect(() => {
    if (!isTauri) return
    return watchUpdates(v => {
      if (v !== dismissed.current) setVersion(v)
    })
  }, [])

  const update = async () => {
    setBusy(true)
    setError('')
    try {
      await saveBoard(current.current)
      await invoke('download_update')
      await saveBoard(current.current)
      await invoke('install_update')
    } catch (e) {
      setError(`Não consegui atualizar: ${e instanceof Error ? e.message : e}`)
      setBusy(false)
    }
  }

  const dismiss = () => {
    dismissed.current = version
    setVersion('')
  }

  if (!version) return null
  return (
    <section className="bar update" aria-label="Atualização">
      <span role="status">
        {error || (busy ? `Baixando a versão ${version}…` : `Versão ${version} disponível`)}
      </span>
      {!busy && (
        <>
          <button type="button" className="text" onClick={update}>
            {error ? 'Tentar de novo' : 'Atualizar'}
          </button>
          <button type="button" className="text" onClick={dismiss}>
            Depois
          </button>
        </>
      )}
    </section>
  )
}
