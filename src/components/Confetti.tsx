import { useMemo } from 'react'

const COLORS = ['#fbbf24', '#fb7185', '#34d399', '#38bdf8', '#a78bfa']

// Full-screen confetti burst. Parent mounts it for a few seconds and
// unmounts; pieces fall once (CSS animation, forwards fill).
export function Confetti({ count = 40 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 1.6 + Math.random() * 1.4,
        color: COLORS[i % COLORS.length],
        size: 6 + Math.random() * 6,
        spin: Math.random() < 0.5 ? 1 : -1,
      })),
    [count],
  )

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {pieces.map((p, i) => (
        <div
          key={i}
          className="animate-confetti absolute rounded-sm"
          style={{
            left: `${p.left}%`,
            top: '-3%',
            width: p.size,
            height: p.size * 0.6,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            ['--spin' as string]: `${p.spin * 720}deg`,
          }}
        />
      ))}
    </div>
  )
}
