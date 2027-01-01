import { invoke } from '@tauri-apps/api/core'

const CHANNEL = 'https://64-177-209-217.nip.io/everyboard/avisos'
const HOUR = 3_600_000
const MINUTE = 60_000

export function watchUpdates(onFound: (version: string) => void) {
  const timers = new Set<number>()
  let channel: EventSource | undefined
  let stopped = false
  let dropped = false

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id)
      fn()
    }, ms)
    timers.add(id)
  }
  const check = async () => {
    try {
      const found = await invoke<{ version: string } | null>('check_update')
      if (found && !stopped) onFound(found.version)
      return !!found
    } catch (e) {
      console.warn('Não consegui procurar atualização', e)
      return false
    }
  }
  const announced = async () => {
    if (!(await check()) && !stopped) later(check, MINUTE)
  }
  const connect = () => {
    if (stopped) return
    const source = new EventSource(CHANNEL)
    channel = source
    source.addEventListener('release', announced)
    source.onopen = () => {
      if (dropped) check()
      dropped = false
    }
    source.onerror = () => {
      dropped = true
      if (source.readyState === EventSource.CLOSED) later(connect, 5 * MINUTE)
    }
  }

  check()
  connect()
  const hourly = window.setInterval(check, HOUR)
  return () => {
    stopped = true
    channel?.close()
    clearInterval(hourly)
    for (const id of timers) clearTimeout(id)
  }
}
