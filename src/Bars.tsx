import { useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft, ArrowUpRight, BringToFront, Circle, Copy, Diamond, Download, Eraser, Grid3x3, Hand, Highlighter, ImagePlus, Keyboard,
  Maximize, Minus, Moon, MousePointer2, PaintBucket, Pen, Plus, Redo2, SendToBack, Slash, Square, StickyNote, Sun, Trash2, Type, Undo2,
} from 'lucide-react'
import { useBoard } from './board'
import { COLORS, type Color, type Tool } from './types'
import { THEMES } from './render'
import * as act from './actions'

export const COLOR_NAMES: Record<Color, string> = { ink: 'Padrão', red: 'Vermelho', orange: 'Laranja', yellow: 'Amarelo', green: 'Verde', blue: 'Azul', purple: 'Roxo', pink: 'Rosa' }
export function Btn({ label, on, children, ...p }: { label: string; on?: boolean; children: ReactNode; onClick(): void; disabled?: boolean }) {
  return <button type="button" className={on ? 'btn on' : 'btn'} aria-label={label} title={label} aria-pressed={on} onMouseDown={e => e.preventDefault()} {...p}>{children}</button>
}
type Mode = 'light' | 'dark'

function Swatches({ value, note, mode }: { value?: Color; note?: boolean; mode: Mode }) {
  const b = useBoard(), t = THEMES[mode]
  return <>{COLORS.map((c, k) => (
    <button key={c} type="button" className={c === value ? 'swatch on' : 'swatch'} style={{ background: (note ? t.note : t.ink)[c] }}
      aria-label={COLOR_NAMES[c]} title={`${COLOR_NAMES[c]} (${k + 1})`} aria-pressed={c === value} onMouseDown={e => e.preventDefault()} onClick={() => b.setColor(c)} />
  ))}</>
}
function Sizes({ value }: { value?: number }) {
  const b = useBoard()
  return <>{[2, 4, 8, 14].map((s, k) => (
    <Btn key={s} label={['Fino', 'Médio', 'Grosso', 'Muito grosso'][k]} on={value === s} onClick={() => b.setSize(s)}><i className="dot" style={{ width: s + 3, height: s + 3 }} /></Btn>
  ))}</>
}

const TOOLS: [Tool, string, string, typeof Pen][][] = [
  [['select', 'Selecionar', 'V', MousePointer2], ['pan', 'Mover o quadro', 'H', Hand]],
  [['pen', 'Caneta', 'P', Pen], ['marker', 'Marca-texto', 'M', Highlighter], ['eraser', 'Borracha', 'E', Eraser]],
  [['note', 'Post-it', 'N', StickyNote], ['text', 'Texto', 'T', Type]],
  [['rect', 'Retângulo', 'R', Square], ['ellipse', 'Elipse', 'O', Circle], ['diamond', 'Losango', 'D', Diamond], ['line', 'Linha', 'L', Slash], ['arrow', 'Seta', 'A', ArrowUpRight]],
]

export function Toolbar({ mode }: { mode: Mode }) {
  const b = useBoard(), file = useRef<HTMLInputElement>(null)
  const colored = !['select', 'pan', 'eraser'].includes(b.tool), sized = colored && b.tool !== 'note' && b.tool !== 'text'
  return (
    <div className="bottom">
      {colored && (
        <div className="bar" role="toolbar" aria-label="Opções da ferramenta">
          <Swatches mode={mode} note={b.tool === 'note' || (b.tool === 'marker' && mode === 'light')} value={b.tool === 'marker' ? b.markerColor : b.tool === 'note' ? b.noteColor : b.color} />
          {sized && <><hr /><Sizes value={b.size} /></>}
        </div>
      )}
      <div className="bar main" role="toolbar" aria-label="Ferramentas">
        {TOOLS.map((g, k) => (
          <div className="group" key={k}>
            {k > 0 && <hr />}
            {g.map(([t, label, key, Icon]) => <Btn key={t} label={`${label} (${key})`} on={b.tool === t} onClick={() => { act.endEdit(b); b.setTool(t) }}><Icon size={20} /></Btn>)}
          </div>
        ))}
        <Btn label="Imagem" onClick={() => file.current!.click()}><ImagePlus size={20} /></Btn>
        <input ref={file} type="file" hidden multiple accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
          onChange={e => { act.addImages(b, [...(e.target.files ?? [])], act.screenToWorld(b, b.view.w / 2, b.view.h / 2)); e.target.value = '' }} />
        <hr />
        <Btn label="Desfazer (Ctrl+Z)" disabled={!b.canUndo} onClick={() => b.undo()}><Undo2 size={20} /></Btn>
        <Btn label="Refazer (Ctrl+Y)" disabled={!b.canRedo} onClick={() => b.redo()}><Redo2 size={20} /></Btn>
      </div>
    </div>
  )
}

export function SelectionBar({ mode }: { mode: Mode }) {
  const b = useBoard(), r = b.selRect(), s = b.selected
  if (!r || b.editing || b.tool !== 'select') return null
  const colors = new Set(s.map(i => i.color)), shapes = s.filter(i => i.type === 'shape')
  const { x, y, z } = b.cam, top = (r.y - y) * z - 58, half = 270
  const left = Math.max(half, Math.min(b.view.w - half, (r.x + r.w / 2 - x) * z))
  return (
    <div className="bar floating" role="toolbar" aria-label="Seleção" style={{ left, top: top > 64 ? top : Math.min(b.view.h - 150, Math.max(64, (r.y + r.h - y) * z + 14)) }}>
      {s.some(i => i.type !== 'image') && <><Swatches mode={mode} note={s.every(i => i.type === 'note')} value={colors.size === 1 ? [...colors][0] : undefined} /><hr /></>}
      {shapes.length > 0 && <Btn label="Preencher" on={shapes.every(i => i.type === 'shape' && i.fill)} onClick={() => { const f = !shapes.every(i => i.type === 'shape' && i.fill); b.update(b.sel, i => (i.type === 'shape' ? { ...i, fill: f } : i)) }}><PaintBucket size={18} /></Btn>}
      <Btn label="Trazer para a frente (])" onClick={() => b.order(true)}><BringToFront size={18} /></Btn>
      <Btn label="Enviar para trás ([)" onClick={() => b.order(false)}><SendToBack size={18} /></Btn>
      <Btn label="Duplicar (Ctrl+D)" onClick={() => b.duplicate()}><Copy size={18} /></Btn>
      <Btn label="Excluir (Delete)" onClick={() => b.remove()}><Trash2 size={18} /></Btn>
    </div>
  )
}

const HELP: [string, string][] = [
  ['Roda do mouse', 'Zoom'], ['Botão direito, do meio ou Espaço + arrastar', 'Mover o quadro'], ['Shift + roda', 'Andar para os lados'],
  ['Shift + 1', 'Ver tudo'], ['Ctrl + 0', 'Zoom 100%'], ['Shift ao desenhar', 'Linha reta, quadrado ou círculo'], ['1 a 8', 'Cores'],
  ['[ e ]', 'Espessura, ou ordem do que está selecionado'], ['Duplo clique', 'Escrever'], ['Tab num post-it', 'Criar o próximo ao lado'],
  ['Alt + arrastar', 'Duplicar'], ['Ctrl ao arrastar', 'Desligar o encaixe'], ['Ctrl + V', 'Colar texto, imagem ou itens'],
]
export function TopBar({ mode, setMode, onBack }: { mode: Mode; setMode(m: Mode): void; onBack(): void }) {
  const b = useBoard(), [help, setHelp] = useState(false), [draft, setDraft] = useState<string | null>(null)
  const rename = async () => {
    const n = draft
    setDraft(null)
    if (n !== null) try { await b.rename(n) } catch (e) { b.notice = String(e); b.emit() }
  }
  return (
    <>
      <div className="bar tl">
        <Btn label="Voltar aos quadros" onClick={onBack}><ArrowLeft size={20} /></Btn>
        <input className="title" aria-label="Nome do quadro" value={draft ?? b.name} spellCheck={false} onFocus={() => setDraft(b.name)} onChange={e => setDraft(e.target.value)}
          onBlur={rename} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setDraft(b.name); const t = e.currentTarget; setTimeout(() => t.blur()) } }} />
        <span className={'state ' + b.saveState} role="status">{{ saved: 'Salvo', dirty: 'Salvando…', error: 'Não salvo' }[b.saveState]}</span>
      </div>
      <div className="bar tr">
        <Btn label="Afastar (Ctrl -)" onClick={() => b.zoomAt(0.8)}><Minus size={18} /></Btn>
        <button type="button" className="zoom" title="Zoom 100% (Ctrl+0)" onClick={() => b.zoomAt(1 / b.cam.z)}>{Math.round(b.cam.z * 100)}%</button>
        <Btn label="Aproximar (Ctrl +)" onClick={() => b.zoomAt(1.25)}><Plus size={18} /></Btn>
        <Btn label="Ver tudo (Shift+1)" onClick={() => b.fit()}><Maximize size={18} /></Btn>
        <hr />
        <Btn label="Trocar fundo: pontos, grade ou liso" onClick={() => b.setBackground(({ dots: 'grid', grid: 'plain', plain: 'dots' } as const)[b.background])}><Grid3x3 size={18} /></Btn>
        <Btn label="Exportar PNG" onClick={() => act.exportPng(b, THEMES[mode])}><Download size={18} /></Btn>
        <Btn label={mode === 'dark' ? 'Tema claro' : 'Tema escuro'} onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}>{mode === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</Btn>
        <Btn label="Atalhos" on={help} onClick={() => setHelp(!help)}><Keyboard size={18} /></Btn>
      </div>
      {help && <dl className="bar help">{HELP.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {b.notice && <div className="bar notice" role="alert"><span>{b.notice}</span>
        {b.saveState === 'error' && <button type="button" className="text" onClick={() => { b.dismiss(); b.flush() }}>Tentar de novo</button>}
        <button type="button" className="text" onClick={() => b.dismiss()}>Fechar</button></div>}
    </>
  )
}
