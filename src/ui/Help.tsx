import { ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'
import { SHORTCUTS } from './shortcuts'

const KEY = 'lousa:help'

function loadOpen(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (Array.isArray(v)) return v
  } catch (e) {
    console.warn('Preferência de atalhos ilegível', e)
  }
  return [SHORTCUTS[0][0]]
}

export function Help() {
  const [open, setOpen] = useState(loadOpen)
  const toggle = (n: string) => {
    const v = open.includes(n) ? open.filter(x => x !== n) : [...open, n]
    setOpen(v)
    localStorage.setItem(KEY, JSON.stringify(v))
  }
  return (
    <section className="bar help" aria-label="Atalhos">
      {SHORTCUTS.map(([name, keys]) => {
        const on = open.includes(name)
        return (
          <section key={name}>
            <button
              type="button"
              aria-expanded={on}
              onMouseDown={e => e.preventDefault()}
              onClick={() => toggle(name)}
            >
              {name}
              {on ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            </button>
            {on && (
              <dl>
                {keys.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )
      })}
    </section>
  )
}
