import { useEffect, useState } from 'react'
import type { CountdownTimeRemaining } from '../types/countdown'
import { calculateTimeRemaining } from '../utils/time'

type TickListener = (nowMs: number) => void

const listeners = new Set<TickListener>()
let timerId: number | null = null

function startSharedClock() {
  if (timerId !== null) return

  const scheduleNextTick = () => {
    const now = Date.now()
    const delay = 1000 - (now % 1000) + 12
    timerId = window.setTimeout(() => {
      const current = Date.now()
      listeners.forEach((fn) => fn(current))
      if (listeners.size > 0) {
        scheduleNextTick()
      } else {
        timerId = null
      }
    }, delay)
  }

  scheduleNextTick()
}

function stopSharedClockIfUnused() {
  if (listeners.size === 0 && timerId !== null) {
    window.clearTimeout(timerId)
    timerId = null
  }
}

export function useSyncedNow(): number {
  const [nowMs, setNowMs] = useState<number>(() => Date.now())

  useEffect(() => {
    const listener: TickListener = (timestamp) => setNowMs(timestamp)
    listeners.add(listener)
    startSharedClock()

    return () => {
      listeners.delete(listener)
      stopSharedClockIfUnused()
    }
  }, [])

  return nowMs
}

export function useCountdown(targetDate: string, targetTime: string): CountdownTimeRemaining {
  const nowMs = useSyncedNow()
  return calculateTimeRemaining(targetDate, targetTime, nowMs)
}
