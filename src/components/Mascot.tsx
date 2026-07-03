import { useAuth } from '../auth/AuthProvider'
import type { Language } from '../lib/types'

export type MascotPose = 'idle' | 'cheer'
export type MascotKind = 'moose' | 'llama' | 'raccoon' | 'gorilla'

export const MASCOTS: { kind: MascotKind; name: string }[] = [
  { kind: 'moose', name: 'Moose' },
  { kind: 'llama', name: 'Llama' },
  { kind: 'raccoon', name: 'Raccoon' },
  { kind: 'gorilla', name: 'Gorilla' },
]

export function defaultMascot(lang: Language): MascotKind {
  return lang === 'sv' ? 'moose' : 'llama'
}

// The signed-in user's mascot: their picked one, or their target
// language's default (moose coaches Swedish, llama coaches Spanish).
export function useMascotKind(): MascotKind {
  const { profile } = useAuth()
  return (profile?.mascot as MascotKind | null) ?? defaultMascot(profile?.target_language ?? 'sv')
}

const FACES: Record<MascotKind, () => React.JSX.Element> = {
  moose: Moose,
  llama: Llama,
  raccoon: Raccoon,
  gorilla: Gorilla,
}

// Pure SVG, animated with the CSS keyframes in index.css.
export function Mascot({ kind, pose, size = 72 }: { kind: MascotKind; pose: MascotPose; size?: number }) {
  const animation = pose === 'cheer' ? 'animate-mascot-cheer' : 'animate-mascot-idle'
  const Face = FACES[kind]
  return (
    <div className={animation} style={{ width: size, height: size }} aria-hidden>
      <Face />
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

function Raccoon() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* ears */}
      <path d="M24 34 L18 14 L40 24 z" fill="#6b6f76" />
      <path d="M76 34 L82 14 L60 24 z" fill="#6b6f76" />
      <path d="M26 30 L23 19 L36 25 z" fill="#3a3d42" />
      <path d="M74 30 L77 19 L64 25 z" fill="#3a3d42" />
      {/* head */}
      <ellipse cx="50" cy="54" rx="27" ry="25" fill="#8b9099" />
      {/* mask */}
      <path d="M23 48 q10 -8 20 -3 q3 -5 7 -5 q4 0 7 5 q10 -5 20 3 q-2 12 -12 14 q-6 1 -10 -4 q-2 3 -5 3 q-3 0 -5 -3 q-4 5 -10 4 q-10 -2 -12 -14 z" fill="#3a3d42" />
      {/* eye patches + eyes */}
      <ellipse cx="38" cy="51" rx="7" ry="6" fill="#fff" opacity="0.92" />
      <ellipse cx="62" cy="51" rx="7" ry="6" fill="#fff" opacity="0.92" />
      <circle cx="38" cy="51" r="3.2" fill="#17181a" />
      <circle cx="62" cy="51" r="3.2" fill="#17181a" />
      <circle cx="39.2" cy="49.8" r="1.1" fill="#fff" />
      <circle cx="63.2" cy="49.8" r="1.1" fill="#fff" />
      {/* muzzle */}
      <ellipse cx="50" cy="68" rx="13" ry="10" fill="#e8e6e1" />
      <ellipse cx="50" cy="63" rx="4.5" ry="3.5" fill="#17181a" />
      <path d="M43 72 q7 5 14 0" stroke="#6b6f76" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function Gorilla() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* ears */}
      <circle cx="21" cy="50" r="8" fill="#3d3d43" />
      <circle cx="79" cy="50" r="8" fill="#3d3d43" />
      <circle cx="21" cy="50" r="4" fill="#57575e" />
      <circle cx="79" cy="50" r="4" fill="#57575e" />
      {/* head */}
      <ellipse cx="50" cy="50" rx="26" ry="26" fill="#3d3d43" />
      {/* crest */}
      <path d="M38 28 q12 -10 24 0 q-6 -3 -12 -3 q-6 0 -12 3 z" fill="#2c2c31" />
      {/* face plate */}
      <path d="M31 48 q4 -10 19 -10 q15 0 19 10 q3 8 -3 16 q-5 8 -16 8 q-11 0 -16 -8 q-6 -8 -3 -16 z" fill="#8a7f78" />
      {/* brow */}
      <path d="M34 45 q7 -5 14 -1 M52 44 q7 -4 14 1" stroke="#2c2c31" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* eyes */}
      <circle cx="42" cy="50" r="3.4" fill="#17181a" />
      <circle cx="58" cy="50" r="3.4" fill="#17181a" />
      <circle cx="43.2" cy="48.8" r="1.1" fill="#fff" />
      <circle cx="59.2" cy="48.8" r="1.1" fill="#fff" />
      {/* nose + smile */}
      <path d="M45 62 q-2 -3 1 -4 q3 2 4 2 q1 0 4 -2 q3 1 1 4 q-2 2 -5 2 q-3 0 -5 -2 z" fill="#57575e" />
      <path d="M42 69 q8 6 16 0" stroke="#57575e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}
