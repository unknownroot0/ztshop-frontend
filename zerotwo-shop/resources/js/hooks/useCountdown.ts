import { useEffect, useState } from 'react'

/** Live HH:MM:SS countdown to the next midnight (rolling daily flash-sale demo). */
export function useCountdown(): string {
  const [left, setLeft] = useState('--:--:--')
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const end = new Date(now)
      end.setHours(23, 59, 59, 999)
      const d = Math.max(0, end.getTime() - now.getTime())
      const h = Math.floor(d / 3600000)
      const m = Math.floor((d % 3600000) / 60000)
      const s = Math.floor((d % 60000) / 1000)
      setLeft(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`)
    }
    tick()
    const t = setInterval(tick, 1000)
    return () => clearInterval(t)
  }, [])
  return left
}
