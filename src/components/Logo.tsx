interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
  className?: string
}

export function Logo({ size = 'md', showTagline = false, className = '' }: LogoProps) {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-14 w-14',
  }

  const textSizes = {
    sm: 'text-base tracking-[0.26em]',
    md: 'text-lg sm:text-xl tracking-[0.28em]',
    lg: 'text-2xl sm:text-3xl tracking-[0.32em]',
  }

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div className={`relative flex-shrink-0 ${iconSizes[size]}`}>
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full drop-shadow-[0_0_12px_rgba(139,92,246,0.55)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="chronovaLogoBg" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#30105E" />
              <stop offset="100%" stopColor="#0B0B0B" />
            </linearGradient>
            <linearGradient id="chronovaRing" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DDD6FE" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#4C1D95" />
            </linearGradient>
          </defs>
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill="url(#chronovaLogoBg)"
            stroke="rgba(139, 92, 246, 0.35)"
            strokeWidth="1.5"
          />
          <circle
            cx="32"
            cy="32"
            r="21"
            stroke="url(#chronovaRing)"
            strokeWidth="2.2"
            strokeDasharray="98 18"
            strokeLinecap="round"
          />
          <path
            d="M22.5 18.5H41.5L32 32L41.5 45.5H22.5L32 32L22.5 18.5Z"
            stroke="#F5F3FA"
            strokeWidth="1.9"
            strokeLinejoin="round"
            fill="rgba(139, 92, 246, 0.22)"
          />
          <circle cx="32" cy="32" r="2.8" fill="#DDD6FE" />
          <circle cx="49" cy="19" r="2.2" fill="#8B5CF6" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span
          className={`font-[var(--font-mystic)] font-semibold uppercase bg-gradient-to-r from-[#F5F3FA] via-[#DDD6FE] to-[#8B5CF6] bg-clip-text text-transparent ${textSizes[size]}`}
          style={{ fontFamily: 'var(--font-mystic)' }}
        >
          CHRONOVA
        </span>
        {showTagline && (
          <span className="mt-0.5 text-[11px] tracking-[0.2em] uppercase text-[#A79BBF]">
            Every Second Brings You Closer.
          </span>
        )}
      </div>
    </div>
  )
}
