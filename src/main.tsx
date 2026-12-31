import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FolderOpen, Moon, Plus, Sun, Trash2 } from 'lucide-react'
import '@fontsource-variable/nunito-sans/index.css'
import './style.css'
import { Board, BoardCtx } from './board'
import { Canvas } from './Canvas'
import { Btn, SelectionBar, Toolbar, TopBar } from './Bars'
import { isTauri, storage, type BoardInfo } from './storage'
import { parse, serialize } from './file'
import { clearImages, imageEvents, THEMES } from './render'
import { endEdit, thumbnail } from './actions'

type Mode = 'light' | 'dark'
const saved = localStorage.getItem('lousa:theme') as Mode | null
const when = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' })

function App() {
  const [mode, setMode] = useState<Mode>(saved ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const [vault, setVault] = useState<string | null | undefined>(undefined)
  const [board, setBoard] = useState<Board | null>(null)
  const [error, setError] = useState('')
  const current = useRef<Board | null>(null)
  current.current = board

  useEffect(() => { document.documentElement.dataset.theme = mode; localStorage.setItem('lousa:theme', mode) }, [mode])
  useEffect(() => { storage.getVault().then(setVault, () => setVault(null)) }, [])
  useEffect(() => {
    if (!isTauri) return
    // salva o que faltar antes de fechar; se falhar, avisa e deixa a janela aberta na primeira vez
    let warned = false
    const un = import('@tauri-apps/api/window').then(({ getCurrentWindow }) => {
      const w = getCurrentWindow()
      return w.onCloseRequested(async e => {
        const b = current.current
        if (b) {
          e.preventDefault(); endEdit(b); await b.flush()
          if (b.saveState === 'error' && !warned) { warned = true; b.notice += ' Feche de novo para sair sem salvar.'; return b.emit() }
        }
        await w.destroy()
      })
    })
    return () => { un.then(f => f()) }
  }, [])

  const pick = async () => { try { const v = await storage.pickVault(); if (v) { clearImages(); setVault(v); setError('') } } catch (e) { setError(String(e)) } }
  const open = async (name: string) => { try { setBoard(await Board.open(name)); setError('') } catch (e) { setError(`${name}: ${e instanceof Error ? e.message : e}`) } }
  const back = async () => {
    if (!board) return
    endEdit(board); await board.flush()
    if (board.saveState !== 'error') setBoard(null)
  }

  if (vault === undefined) return null
  if (!vault) return (
    <main className="welcome">
      <h1>Everyboard</h1>
      <p>Escolha uma pasta do seu computador para ser o vault. Cada quadro vira um arquivo dentro dela, e nada sai da sua máquina.</p>
      <button type="button" className="primary" onClick={pick}><FolderOpen size={18} /> Escolher pasta</button>
      {error && <p role="alert" className="error">{error}</p>}
    </main>
  )
  if (board) return (
    <BoardCtx.Provider value={board}>
      <div className="stage"><Canvas theme={THEMES[mode]} /><SelectionBar mode={mode} /><TopBar mode={mode} setMode={setMode} onBack={back} /><Toolbar mode={mode} /></div>
    </BoardCtx.Provider>
  )
  return <Home key={vault} {...{ vault, mode, setMode, pick, open, error, setError }} />
}

function Home({ vault, mode, setMode, pick, open, error, setError }: {
  vault: string; mode: Mode; setMode(m: Mode): void; pick(): void; open(n: string): void; error: string; setError(s: string): void
}) {
  const [list, setList] = useState<BoardInfo[] | null>(null), [confirm, setConfirm] = useState<string | null>(null)
  const load = useCallback(() => storage.list().then(setList, e => { setList([]); setError(String(e)) }), [setError])
  useEffect(() => { load(); window.addEventListener('focus', load); return () => window.removeEventListener('focus', load) }, [load])
  const create = async () => {
    for (let n = 1; ; n++) {
      const name = n === 1 ? 'Novo quadro' : `Novo quadro ${n}`
      try { await storage.write(name, serialize([], 'dots'), null); return open(name) } catch (e) { if (e !== 'exists') return setError(String(e)) }
    }
  }
  const trash = async (n: string) => { setConfirm(null); try { await storage.trash(n); load() } catch (e) { setError(String(e)) } }
  return (
    <main className="home">
      <header>
        <h1>Everyboard</h1>
        <button type="button" className="vault" title="Trocar a pasta do vault" onClick={pick}><FolderOpen size={16} /><span>{vault}</span></button>
        <Btn label={mode === 'dark' ? 'Tema claro' : 'Tema escuro'} onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>{mode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</Btn>
        <button type="button" className="primary" onClick={create}><Plus size={18} /> Novo quadro</button>
      </header>
      {error && <p role="alert" className="error">{error}</p>}
      {list?.length === 0 && <p className="empty">Nenhum quadro nesta pasta ainda. Crie o primeiro em “Novo quadro”.</p>}
      <ul>
        {list?.map(q => (
          <li key={q.name}>
            <button type="button" className="card" onClick={() => open(q.name)}>
              <Thumb info={q} mode={mode} /><strong>{q.name}</strong><time>{when.format(q.modified)}</time>
            </button>
            {confirm === q.name
              ? <div className="confirm"><span>Mover para a lixeira do vault?</span><button type="button" className="text" onClick={() => trash(q.name)}>Mover</button><button type="button" className="text" onClick={() => setConfirm(null)}>Cancelar</button></div>
              : <Btn label={`Excluir ${q.name}`} onClick={() => setConfirm(q.name)}><Trash2 size={16} /></Btn>}
          </li>
        ))}
      </ul>
    </main>
  )
}

function Thumb({ info, mode }: { info: BoardInfo; mode: Mode }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let off = false, draw = () => {}
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      try {
        const [s] = await storage.read(info.name), { items } = parse(s)
        await document.fonts.ready
        draw = () => { if (!off && ref.current) thumbnail(ref.current, items, THEMES[mode]) }
        draw(); imageEvents.addEventListener('load', draw)
        if (off) imageEvents.removeEventListener('load', draw)
      } catch { /* arquivo ilegível: o erro aparece ao abrir */ }
    })
    io.observe(ref.current!)
    return () => { off = true; io.disconnect(); imageEvents.removeEventListener('load', draw) }
  }, [info.name, info.modified, mode])
  return <canvas ref={ref} width={520} height={320} />
}

createRoot(document.getElementById('root')!).render(<App />)
