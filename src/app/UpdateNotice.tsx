import { invoke } from '@tauri-apps/api/core'
import { type RefObject, useEffect, useState } from 'react'
import { endEdit } from '../actions/edit'
import type { Board } from '../core/board'
import { isTauri } from '../storage'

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

  useEffect(() => {
    if (!isTauri) return
    invoke<{ version: string } | null>('check_update').then(
      u => setVersion(u?.version ?? ''),
      e => console.warn('Não consegui procurar atualização', e),
    )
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
          <button type="button" className="text" onClick={() => setVersion('')}>
            Depois
          </button>
        </>
      )}
    </section>
  )
}
