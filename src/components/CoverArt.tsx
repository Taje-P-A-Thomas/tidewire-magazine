// Generated cover art: a deterministic SVG from the article slug, tinted with
// the section colour. Gives every story a distinct image with no photo library.
type Props = {
  seed: string
  color: string
  variant?: string | null
  className?: string
  title?: string
}

function rng(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export default function CoverArt({ seed, color, variant = 'tide', className, title }: Props) {
  const r = rng(seed)
  const id = `g${seed.replace(/[^a-z0-9]/gi, '').slice(0, 12)}${variant}`
  const W = 1600
  const H = 900
  let shapes: React.ReactNode = null

  if (variant === 'tide') {
    shapes = Array.from({ length: 14 }).map((_, i) => {
      const y = 120 + i * 58
      const a = 30 + r() * 60
      const f = 0.003 + r() * 0.004
      const ph = r() * 6
      let d = `M0 ${y}`
      for (let x = 0; x <= W; x += 40) d += ` L${x} ${(y + Math.sin(x * f + ph) * a).toFixed(1)}`
      return (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={color}
          strokeOpacity={0.18 + (i / 14) * 0.7}
          strokeWidth={2 + (i % 3)}
        />
      )
    })
  } else if (variant === 'circuit') {
    const items: React.ReactNode[] = []
    for (let i = 0; i < 46; i++) {
      const x = Math.round((r() * W) / 50) * 50
      const y = Math.round((r() * H) / 50) * 50
      const len = 100 + Math.round(r() * 6) * 50
      const horiz = r() > 0.5
      const x2 = horiz ? x + len : x
      const y2 = horiz ? y : y + len
      items.push(
        <line
          key={`l${i}`}
          x1={x}
          y1={y}
          x2={x2}
          y2={y2}
          stroke={color}
          strokeOpacity={0.25 + r() * 0.6}
          strokeWidth={3}
          strokeLinecap="round"
        />,
      )
      items.push(
        <circle
          key={`c${i}`}
          cx={x2}
          cy={y2}
          r={7 + r() * 6}
          fill="none"
          stroke={color}
          strokeWidth={3}
        />,
      )
    }
    shapes = items
  } else if (variant === 'sun') {
    const cx = 300 + r() * 1000
    const cy = 250 + r() * 400
    shapes = (
      <>
        {Array.from({ length: 16 }).map((_, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={60 + i * 55}
            fill="none"
            stroke={color}
            strokeOpacity={0.9 - i * 0.05}
            strokeWidth={i % 4 === 0 ? 10 : 3}
          />
        ))}
        <circle cx={cx} cy={cy} r={110} fill={color} />
      </>
    )
  } else {
    shapes = Array.from({ length: 9 }).map((_, i) => {
      const cx = r() * W
      const cy = r() * H
      const rad = 120 + r() * 260
      return (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={rad}
          fill={color}
          fillOpacity={0.15 + r() * 0.45}
          style={{ mixBlendMode: 'screen' }}
        />
      )
    })
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      role="img"
      aria-label={title ? `Illustration for ${title}` : 'Illustration'}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b1020" />
          <stop offset="1" stopColor="#121a2e" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id})`} />
      {shapes}
    </svg>
  )
}
