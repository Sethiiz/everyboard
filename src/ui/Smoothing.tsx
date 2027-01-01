import { useBoard } from '../core/boardContext'

export function Smoothing() {
  const b = useBoard()
  return (
    <label className="smooth" title="Quanto maior, mais a tinta vem atrás do cursor e mais liso fica o traço">
      Suavização
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={b.smooth}
        onChange={e => b.setSmooth(+e.target.value)}
        onPointerUp={e => e.currentTarget.blur()}
      />
      <output>{b.smooth}%</output>
    </label>
  )
}
