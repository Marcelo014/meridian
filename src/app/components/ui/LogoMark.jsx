// Meridian mark: a shallow arc (the horizon), a vertical line through its
// centre (the meridian) and a small sun on the line above the arc.
export default function LogoMark({ size = 24, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className={className}
      style={{ color: 'var(--emerald)', flexShrink: 0 }}>
      <path d="M4.5 23.5 Q16 13.5 27.5 23.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="16" y1="4" x2="16" y2="28" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="16" cy="11" r="3.4" fill="currentColor" />
    </svg>
  )
}
