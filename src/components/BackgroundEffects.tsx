export function BackgroundEffects() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0B0B0B]"
      aria-hidden="true"
    >
      {/* Top mystic purple radial nebula */}
      <div
        className="animate-pulse-slow absolute -top-48 left-1/2 h-[640px] w-[960px] -translate-x-1/2 rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(48, 16, 94, 0.72) 0%, rgba(25, 11, 46, 0.42) 48%, rgba(11, 11, 11, 0) 75%)',
        }}
      />

      {/* Left cosmic neon violet accent */}
      <div
        className="absolute top-[36%] -left-48 h-[460px] w-[460px] rounded-full opacity-35 blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(139, 92, 246, 0.36) 0%, rgba(25, 11, 46, 0) 70%)',
        }}
      />

      {/* Right deep mystic glow */}
      <div
        className="absolute right-[-140px] bottom-[10%] h-[520px] w-[520px] rounded-full opacity-40 blur-[140px]"
        style={{
          background:
            'radial-gradient(circle, rgba(48, 16, 94, 0.65) 0%, rgba(11, 11, 11, 0) 72%)',
        }}
      />

      {/* Subtle cosmic star grid texture */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(245, 243, 250, 0.9) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
    </div>
  )
}
