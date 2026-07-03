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
      <ellipse cx="27" cy="27" rx="10" ry="9" fill="#a39c8f" transform="rotate(-15 27 27)" />
      <ellipse cx="73" cy="27" rx="10" ry="9" fill="#a39c8f" transform="rotate(15 73 27)" />
      <ellipse cx="28" cy="28" rx="5.5" ry="5" fill="#5a534a" transform="rotate(-15 28 28)" />
      <ellipse cx="72" cy="28" rx="5.5" ry="5" fill="#5a534a" transform="rotate(15 72 28)" />
      {/* head */}
      <ellipse cx="50" cy="54" rx="26" ry="24" fill="#b3ac9e" />
      {/* white cheeks / muzzle base */}
      <ellipse cx="50" cy="63" rx="19" ry="16" fill="#f6f1e6" />
      {/* mask */}
      <path d="M27 47 q9 -7 17 -2 q3 -3 6 -3 q3 0 6 3 q8 -5 17 2 q1 6 -4 9 q-5 3 -12 0 q-3 3 -7 3 q-4 0 -7 -3 q-7 3 -12 0 q-5 -3 -4 -9 z" fill="#4b453d" />
      {/* eyes */}
      <ellipse cx="40" cy="50" rx="6" ry="5.4" fill="#fff" />
      <ellipse cx="60" cy="50" rx="6" ry="5.4" fill="#fff" />
      <circle cx="40" cy="50.5" r="3.2" fill="#1c1a16" />
      <circle cx="60" cy="50.5" r="3.2" fill="#1c1a16" />
      <circle cx="41.3" cy="49" r="1.2" fill="#fff" />
      <circle cx="61.3" cy="49" r="1.2" fill="#fff" />
      {/* blush */}
      <ellipse cx="33" cy="63" rx="4" ry="2.6" fill="#e3b3ae" opacity="0.8" />
      <ellipse cx="67" cy="63" rx="4" ry="2.6" fill="#e3b3ae" opacity="0.8" />
      {/* nose + smile */}
      <ellipse cx="50" cy="63" rx="3.5" ry="2.8" fill="#33302b" />
      <path d="M43 70 q7 5 14 0" stroke="#8f8677" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function Gorilla() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* ears */}
      <circle cx="20" cy="53" r="8.5" fill="#4a423b" />
      <circle cx="80" cy="53" r="8.5" fill="#4a423b" />
      <circle cx="20" cy="53" r="4.2" fill="#6b6058" />
      <circle cx="80" cy="53" r="4.2" fill="#6b6058" />
      {/* head */}
      <ellipse cx="50" cy="50" rx="26" ry="25" fill="#4a423b" />
      {/* brow ridge */}
      <path d="M28 42 q22 -14 44 0 q-4 6 -22 6 q-18 0 -22 -6 z" fill="#3a332d" />
      {/* face plate */}
      <ellipse cx="50" cy="60" rx="21" ry="18" fill="#c9a98a" />
      {/* eyes */}
      <ellipse cx="41" cy="53" rx="5.4" ry="5" fill="#f4ece0" />
      <ellipse cx="59" cy="53" rx="5.4" ry="5" fill="#f4ece0" />
      <circle cx="41" cy="53.5" r="3" fill="#1c1a16" />
      <circle cx="59" cy="53.5" r="3" fill="#1c1a16" />
      <circle cx="42.2" cy="52" r="1.1" fill="#fff" />
      <circle cx="60.2" cy="52" r="1.1" fill="#fff" />
      {/* nostrils */}
      <ellipse cx="45" cy="66" rx="2.6" ry="3.4" fill="#8a7358" />
      <ellipse cx="55" cy="66" rx="2.6" ry="3.4" fill="#8a7358" />
      {/* smile */}
      <path d="M42 73 q8 6 16 0" stroke="#8a7358" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  )
}
