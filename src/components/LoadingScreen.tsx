import { useEffect, useState } from 'react'
import { Logo } from './Logo'

export function LoadingScreen() {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'gone'>('visible')

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setPhase('fading'), 550)
    const doneTimer = window.setTimeout(() => setPhase('gone'), 950)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [])

  if (phase === 'gone') return null

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0B0B] transition-opacity duration-400 ${
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      aria-label="Loading Chronova"
    >
      <div className="relative flex flex-col items-center">
        {/* Mystic orbital glow behind brand */}
        <div
          className="absolute -inset-16 rounded-full blur-3xl opacity-50"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.4) 0%, rgba(48,16,94,0.35) 50%, transparent 75%)',
          }}
        />
        <div className="relative flex flex-col items-center gap-5">
          <Logo size="lg" />
          <p className="text-xs tracking-[0.28em] uppercase text-[#A79BBF]">
            Every Second Brings You Closer.
          </p>
          <div className="mt-2 h-1 w-40 overflow-hidden rounded-full bg-[#190B2E]">
            <div className="h-full w-full origin-left animate-pulse rounded-full bg-gradient-to-r from-[#30105E] via-[#8B5CF6] to-[#C4B5FD]" />
          </div>
        </div>
      </div>
    </div>
  )
}
