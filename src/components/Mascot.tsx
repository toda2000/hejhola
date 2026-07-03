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
  const outline = '#2a272e'
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* ears */}
      <path d="M19 36 q-3 -18 12 -21 q10 5 11 17 z" fill="#8f8b91" stroke={outline} strokeWidth="2" strokeLinejoin="round" />
      <path d="M81 36 q3 -18 -12 -21 q-10 5 -11 17 z" fill="#8f8b91" stroke={outline} strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 32 q-1 -10 7 -12 q5 3 6 10 z" fill="#3a3740" />
      <path d="M76 32 q1 -10 -7 -12 q-5 3 -6 10 z" fill="#3a3740" />
      {/* head with cheek fluff spikes */}
      <path
        d="M50 26 q17 0 24 12 q4 7 3 14 l6 3 -5 4 4 5 -7 2 q-5 12 -25 12 q-20 0 -25 -12 l-7 -2 4 -5 -5 -4 6 -3 q-1 -7 3 -14 q7 -12 24 -12 z"
        fill="#8f8b91"
        stroke={outline}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* top fur spike */}
      <path d="M46 26.5 l4 -7 l4 7 z" fill="#5f5b63" stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
      {/* darker crown */}
      <path d="M28 44 q3 -16 22 -16 q19 0 22 16 q-9 -5 -22 -5 q-13 0 -22 5 z" fill="#5f5b63" />
      {/* white lower face */}
      <path d="M30 58 q4 -8 20 -8 q16 0 20 8 q2 10 -8 15 q-6 3 -12 3 q-6 0 -12 -3 q-10 -5 -8 -15 z" fill="#ffffff" />
      {/* white brows */}
      <ellipse cx="37" cy="41.5" rx="9.5" ry="4.5" fill="#ffffff" transform="rotate(-12 37 41.5)" />
      <ellipse cx="63" cy="41.5" rx="9.5" ry="4.5" fill="#ffffff" transform="rotate(12 63 41.5)" />
      {/* black eye patches sweeping outward */}
      <path d="M46 46 q-8 -4 -16 0 q-7 4 -6 10 q8 5 16 2 q7 -3 6 -12 z" fill="#1f1d21" />
      <path d="M54 46 q8 -4 16 0 q7 4 6 10 q-8 5 -16 2 q-7 -3 -6 -12 z" fill="#1f1d21" />
      {/* eyes */}
      <circle cx="38" cy="50" r="5.4" fill="#fff" />
      <circle cx="62" cy="50" r="5.4" fill="#fff" />
      <circle cx="38.5" cy="50.5" r="3.4" fill="#17161a" />
      <circle cx="61.5" cy="50.5" r="3.4" fill="#17161a" />
      <circle cx="39.8" cy="49" r="1.3" fill="#fff" />
      <circle cx="62.8" cy="49" r="1.3" fill="#fff" />
      {/* nose */}
      <path d="M45.5 59.5 q4.5 -3 9 0 q-1 5 -4.5 5 q-3.5 0 -4.5 -5 z" fill="#1f1d21" />
      {/* w mouth */}
      <path d="M50 64 l0 3.5 M50 67.5 q-3 3.5 -6.5 1 M50 67.5 q3 3.5 6.5 1" stroke={outline} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* whisker dots */}
      <circle cx="31" cy="63" r="1" fill="#8f8b91" />
      <circle cx="34.5" cy="66" r="1" fill="#8f8b91" />
      <circle cx="69" cy="63" r="1" fill="#8f8b91" />
      <circle cx="65.5" cy="66" r="1" fill="#8f8b91" />
    </svg>
  )
}

function Gorilla() {
  const outline = '#232227'
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* ears with warm inner */}
      <circle cx="20" cy="52" r="9" fill="#3a3a40" stroke={outline} strokeWidth="2" />
      <circle cx="80" cy="52" r="9" fill="#3a3a40" stroke={outline} strokeWidth="2" />
      <circle cx="19.5" cy="52" r="4.5" fill="#ef8d77" />
      <circle cx="80.5" cy="52" r="4.5" fill="#ef8d77" />
      {/* head */}
      <ellipse cx="50" cy="52" rx="29" ry="27" fill="#3a3a40" stroke={outline} strokeWidth="2" />
      {/* hair tuft */}
      <path d="M44 25.5 q2 -6 6 -6.5 q-1 3 0 5 q2.5 -3 5.5 -2.5 q-1.5 4 -4 6 z" fill="#232227" />
      {/* face plate: brow arch flowing into rounded jaw */}
      <path
        d="M29 48 q0 -13 11 -13 q6 0 10 3 q4 -3 10 -3 q11 0 11 13 q0 5 -2 8 q4 13 -8 19 q-5.5 2.5 -11 2.5 q-5.5 0 -11 -2.5 q-12 -6 -8 -19 q-2 -3 -2 -8 z"
        fill="#b9b6bd"
        stroke={outline}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* eyes: outlined, big and shiny */}
      <ellipse cx="40" cy="49.5" rx="6" ry="5.6" fill="#fff" stroke={outline} strokeWidth="1.8" />
      <ellipse cx="60" cy="49.5" rx="6" ry="5.6" fill="#fff" stroke={outline} strokeWidth="1.8" />
      <circle cx="40.5" cy="50" r="3.6" fill="#4a3626" />
      <circle cx="59.5" cy="50" r="3.6" fill="#4a3626" />
      <circle cx="41" cy="50.4" r="1.9" fill="#17161a" />
      <circle cx="59" cy="50.4" r="1.9" fill="#17161a" />
      <circle cx="42" cy="48.4" r="1.3" fill="#fff" />
      <circle cx="60.8" cy="48.4" r="1.3" fill="#fff" />
      {/* flat nose */}
      <path d="M44 60 q6 -2.5 12 0 q1 3 -1.5 4.5 q-4.5 2 -9 0 q-2.5 -1.5 -1.5 -4.5 z" fill="#a09da5" />
      <ellipse cx="46" cy="62" rx="2" ry="1.6" fill="#232227" />
      <ellipse cx="54" cy="62" rx="2" ry="1.6" fill="#232227" />
      {/* big grin with teeth */}
      <path
        d="M35 67 q15 13 30 0 q-1 10 -8 13 q-3.5 1.5 -7 1.5 q-3.5 0 -7 -1.5 q-7 -3 -8 -13 z"
        fill="#2b2a2f"
        stroke={outline}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M37.5 68.5 q12.5 10 25 0 q-0.5 4.5 -12.5 4.5 q-12 0 -12.5 -4.5 z" fill="#ffffff" />
      {/* smile-end curls */}
      <path d="M34 66 q-2 0 -3 -2 M66 66 q2 0 3 -2" stroke={outline} strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}
