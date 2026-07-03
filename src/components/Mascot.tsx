import type { Language } from '../lib/types'

export type MascotPose = 'idle' | 'cheer'

// One friendly face per target language: the moose coaches Swedish, the
// llama coaches Spanish. Pure SVG, animated with the CSS keyframes in
// index.css.
export function Mascot({ lang, pose, size = 72 }: { lang: Language; pose: MascotPose; size?: number }) {
  const animation = pose === 'cheer' ? 'animate-mascot-cheer' : 'animate-mascot-idle'
  return (
    <div className={animation} style={{ width: size, height: size }} aria-hidden>
      {lang === 'sv' ? <Moose /> : <Llama />}
    </div>
  )
}

function Moose() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* antlers */}
      <path d="M22 30 q-12 -2 -14 -14 q8 0 12 5 q-2 -8 2 -14 q6 6 6 16 z" fill="#b98a5e" />
      <path d="M78 30 q12 -2 14 -14 q-8 0 -12 5 q2 -8 -2 -14 q-6 6 -6 16 z" fill="#b98a5e" />
      {/* ears */}
      <ellipse cx="26" cy="36" rx="9" ry="6" fill="#7c5537" transform="rotate(-25 26 36)" />
      <ellipse cx="74" cy="36" rx="9" ry="6" fill="#7c5537" transform="rotate(25 74 36)" />
      {/* head */}
      <ellipse cx="50" cy="52" rx="26" ry="24" fill="#8f6543" />
      {/* muzzle */}
      <ellipse cx="50" cy="66" rx="18" ry="14" fill="#c9a276" />
      {/* eyes */}
      <circle cx="41" cy="47" r="3.5" fill="#1e1712" />
      <circle cx="59" cy="47" r="3.5" fill="#1e1712" />
      <circle cx="42.2" cy="45.8" r="1.2" fill="#fff" />
      <circle cx="60.2" cy="45.8" r="1.2" fill="#fff" />
      {/* nostrils + smile */}
      <ellipse cx="43" cy="64" rx="2.5" ry="3" fill="#7c5537" />
      <ellipse cx="57" cy="64" rx="2.5" ry="3" fill="#7c5537" />
      <path d="M42 72 q8 6 16 0" stroke="#7c5537" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function Llama() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* ears */}
      <path d="M32 22 q-2 -14 6 -16 q6 6 4 18 z" fill="#e8d5b5" />
      <path d="M68 22 q2 -14 -6 -16 q-6 6 -4 18 z" fill="#e8d5b5" />
      <path d="M35 20 q-1 -9 3 -11 q4 4 3 12 z" fill="#d9899b" />
      <path d="M65 20 q1 -9 -3 -11 q-4 4 -3 12 z" fill="#d9899b" />
      {/* fluff */}
      <circle cx="38" cy="28" r="9" fill="#f3e6c9" />
      <circle cx="50" cy="24" r="10" fill="#f3e6c9" />
      <circle cx="62" cy="28" r="9" fill="#f3e6c9" />
      {/* head */}
      <ellipse cx="50" cy="52" rx="24" ry="26" fill="#f3e6c9" />
      {/* muzzle */}
      <ellipse cx="50" cy="66" rx="15" ry="12" fill="#fdf6e3" />
      {/* eyes */}
      <circle cx="41" cy="46" r="3.5" fill="#2b2016" />
      <circle cx="59" cy="46" r="3.5" fill="#2b2016" />
      <circle cx="42.2" cy="44.8" r="1.2" fill="#fff" />
      <circle cx="60.2" cy="44.8" r="1.2" fill="#fff" />
      {/* blush */}
      <ellipse cx="32" cy="56" rx="4.5" ry="3" fill="#e8b4b8" />
      <ellipse cx="68" cy="56" rx="4.5" ry="3" fill="#e8b4b8" />
      {/* nose + smile */}
      <path d="M46 61 q4 -3 8 0 q-2 4 -4 4 q-2 0 -4 -4" fill="#d9899b" />
      <path d="M43 70 q7 6 14 0" stroke="#c9a276" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}
