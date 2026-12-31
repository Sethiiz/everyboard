import { FolderOpen, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { serialize } from '../core/file'
import { type BoardInfo, storage } from '../storage'
import { type Look, themeOf } from '../themes/look'
import { Btn } from '../ui/Btn'
import { ThemeButton } from '../ui/ThemeButton'
import { Thumb } from './Thumb'

const when = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })

export function Home({
  vault,
  look,
  setLook,
  pick,
  open,
  error,
  setError,
}: {
  vault: string
  look: Look
  setLook(l: Look): void
  pick(): void
  open(n: string): void
  error: string
  setError(s: string): void
}) {
  const [list, setList] = useState<BoardInfo[] | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  const load = useCallback(
    () =>
      storage.list().then(setList, e => {
        setList([])
        setError(String(e))
      }),
    [setError],
  )
  useEffect(() => {
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [load])
  const create = async () => {
    for (let n = 1; ; n++) {
      const name = n === 1 ? 'Novo quadro' : `Novo quadro ${n}`
      try {
        await storage.write(name, serialize([], 'dots'), null)
        return open(name)
      } catch (e) {
        if (e !== 'exists') return setError(String(e))
      }
    }
  }
  const trash = async (n: string) => {
    setConfirm(null)
    try {
      await storage.trash(n)
      load()
    } catch (e) {
      setError(String(e))
    }
  }
  return (
    <main className="home">
      <header>
        <h1>Everyboard</h1>
        <button type="button" className="vault" title="Trocar a pasta do vault" onClick={pick}>
          <FolderOpen size={16} />
          <span>{vault}</span>
        </button>
        <ThemeButton look={look} setLook={setLook} />
        <button type="button" className="primary" onClick={create}>
          <Plus size={18} /> Novo quadro
        </button>
      </header>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {list?.length === 0 && (
        <p className="empty">Nenhum quadro nesta pasta ainda. Crie o primeiro em “Novo quadro”.</p>
      )}
      <ul>
        {list?.map(q => (
          <li key={q.name}>
            <button type="button" className="card" onClick={() => open(q.name)}>
              <Thumb key={q.modified} info={q} theme={themeOf(look)} />
              <strong>{q.name}</strong>
              <time>{when.format(q.modified)}</time>
            </button>
            {confirm === q.name ? (
              <div className="confirm">
                <span>Mover para a lixeira do vault?</span>
                <button type="button" className="text" onClick={() => trash(q.name)}>
                  Mover
                </button>
                <button type="button" className="text" onClick={() => setConfirm(null)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <Btn label={`Excluir ${q.name}`} onClick={() => setConfirm(q.name)}>
                <Trash2 size={16} />
              </Btn>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
