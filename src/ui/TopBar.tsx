import { ArrowLeft, Download, Keyboard, Maximize, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { exportPng } from '../actions/export'
import { useBoard } from '../core/boardContext'
import { type Look, themeOf } from '../themes/look'
import { Btn } from './Btn'
import { GridButton } from './GridButton'
import { Help } from './Help'
import { percent } from './percent'
import { ThemeButton } from './ThemeButton'

export function TopBar({ look, setLook, onBack }: { look: Look; setLook(l: Look): void; onBack(): void }) {
  const b = useBoard()
  const [help, setHelp] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const rename = async () => {
    const n = draft
    setDraft(null)
    if (n !== null)
      try {
        await b.rename(n)
      } catch (e) {
        b.notice = String(e)
        b.emit()
      }
  }
  return (
    <>
      <div className="bar tl">
        <Btn label="Voltar aos quadros" onClick={onBack}>
          <ArrowLeft size={20} />
        </Btn>
        <input
          className="title"
          aria-label="Nome do quadro"
          value={draft ?? b.name}
          spellCheck={false}
          onFocus={() => setDraft(b.name)}
          onChange={e => setDraft(e.target.value)}
          onBlur={rename}
          onKeyDown={e => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setDraft(b.name)
              const t = e.currentTarget
              setTimeout(() => t.blur())
            }
          }}
        />
        <span className={`state ${b.saveState}`} role="status">
          {{ saved: 'Salvo', dirty: 'Salvando…', error: 'Não salvo' }[b.saveState]}
        </span>
      </div>
      <div className="bar tr">
        <Btn label="Afastar (Ctrl -)" onClick={() => b.zoomAt(0.8)}>
          <Minus size={18} />
        </Btn>
        <button
          type="button"
          className="zoom"
          title="Zoom 100% (Ctrl+0)"
          onClick={() => b.zoomAt(1 / b.cam.z)}
        >
          {percent(b.cam.z)}
        </button>
        <Btn label="Aproximar (Ctrl +)" onClick={() => b.zoomAt(1.25)}>
          <Plus size={18} />
        </Btn>
        <Btn label="Ver tudo (Shift+1)" onClick={() => b.fit()}>
          <Maximize size={18} />
        </Btn>
        <hr />
        <GridButton look={look} setLook={setLook} />
        <Btn label="Exportar PNG" onClick={() => exportPng(b, themeOf(look))}>
          <Download size={18} />
        </Btn>
        <ThemeButton look={look} setLook={setLook} />
        <Btn label="Atalhos" on={help} onClick={() => setHelp(!help)}>
          <Keyboard size={18} />
        </Btn>
      </div>
      {help && <Help />}
      {b.notice && (
        <div className="bar notice" role="alert">
          <span>{b.notice}</span>
          {b.saveState === 'error' && (
            <button
              type="button"
              className="text"
              onClick={() => {
                b.dismiss()
                b.flush()
              }}
            >
              Tentar de novo
            </button>
          )}
          <button type="button" className="text" onClick={() => b.dismiss()}>
            Fechar
          </button>
        </div>
      )}
    </>
  )
}
