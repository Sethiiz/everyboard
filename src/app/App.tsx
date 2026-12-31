import { FolderOpen } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { endEdit } from '../actions/edit'
import { Canvas } from '../canvas/Canvas'
import { Board } from '../core/board'
import { BoardCtx } from '../core/boardContext'
import { clearImages } from '../draw/images'
import { storage } from '../storage'
import { applyLook, type Look, loadLook, themeOf } from '../themes/look'
import { QuickMenu } from '../ui/QuickMenu'
import { SelectionBar } from '../ui/SelectionBar'
import { Toolbar } from '../ui/Toolbar'
import { TopBar } from '../ui/TopBar'
import { Home } from './Home'
import { UpdateNotice } from './UpdateNotice'
import { useSaveOnClose } from './useSaveOnClose'

export function App() {
  const [look, setLook] = useState<Look>(loadLook)
  const { mode } = look
  const [vault, setVault] = useState<string | null | undefined>(undefined)
  const [board, setBoard] = useState<Board | null>(null)
  const [error, setError] = useState('')
  const current = useRef<Board | null>(null)
  current.current = board

  useLayoutEffect(() => applyLook(look), [look])
  useEffect(() => {
    storage.getVault().then(setVault, () => setVault(null))
  }, [])
  useSaveOnClose(current)

  const pick = async () => {
    try {
      const v = await storage.pickVault()
      if (v) {
        clearImages()
        setVault(v)
        setError('')
      }
    } catch (e) {
      setError(String(e))
    }
  }
  const open = async (name: string) => {
    try {
      setBoard(await Board.open(name))
      setError('')
    } catch (e) {
      setError(`${name}: ${e instanceof Error ? e.message : e}`)
    }
  }
  const back = async () => {
    if (!board) return
    endEdit(board)
    await board.flush()
    if (board.saveState !== 'error') setBoard(null)
  }

  const screen = () => {
    if (vault === undefined) return null
    if (!vault)
      return (
        <main className="welcome">
          <h1>Everyboard</h1>
          <p>
            Escolha uma pasta do seu computador para ser o vault. Cada quadro vira um arquivo dentro dela, e
            nada sai da sua máquina.
          </p>
          <button type="button" className="primary" onClick={pick}>
            <FolderOpen size={18} /> Escolher pasta
          </button>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </main>
      )
    if (board)
      return (
        <BoardCtx.Provider value={board}>
          <div className="stage">
            <Canvas theme={themeOf(look)} />
            <SelectionBar mode={mode} />
            <QuickMenu />
            <TopBar look={look} setLook={setLook} onBack={back} />
            <Toolbar mode={mode} />
          </div>
        </BoardCtx.Provider>
      )
    return <Home key={vault} {...{ vault, look, setLook, pick, open, error, setError }} />
  }
  return (
    <>
      {screen()}
      <UpdateNotice current={current} />
    </>
  )
}
