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
      {/* ears: soft triangles with dark inner */}
      <path d="M20 34 q-2 -15 10 -18 q9 4 10 15 z" fill="#9b948a" />
      <path d="M80 34 q2 -15 -10 -18 q-9 4 -10 15 z" fill="#9b948a" />
      <path d="M24 31 q-1 -9 6 -11 q5 3 6 9 z" fill="#59524a" />
      <path d="M76 31 q1 -9 -6 -11 q-5 3 -6 9 z" fill="#59524a" />
      {/* head */}
      <ellipse cx="50" cy="53" rx="27" ry="25" fill="#9b948a" />
      {/* cream face */}
      <ellipse cx="50" cy="61" rx="21" ry="17" fill="#f5f0e5" />
      {/* forehead stripe */}
      <path d="M46.5 30 q3.5 -2 7 0 q0.5 6 -1 11 q-2.5 1.5 -5 0 q-1.5 -5 -1 -11 z" fill="#7b746a" />
      {/* eye patches: tilted rounded ovals */}
      <ellipse cx="38.5" cy="50" rx="9" ry="7" fill="#4e463d" transform="rotate(-14 38.5 50)" />
      <ellipse cx="61.5" cy="50" rx="9" ry="7" fill="#4e463d" transform="rotate(14 61.5 50)" />
      {/* eyes inside the patches */}
      <ellipse cx="39" cy="50" rx="4.6" ry="4.2" fill="#fff" />
      <ellipse cx="61" cy="50" rx="4.6" ry="4.2" fill="#fff" />
      <circle cx="39.2" cy="50.6" r="2.7" fill="#1c1a16" />
      <circle cx="60.8" cy="50.6" r="2.7" fill="#1c1a16" />
      <circle cx="40.2" cy="49.4" r="1" fill="#fff" />
      <circle cx="61.8" cy="49.4" r="1" fill="#fff" />
      {/* blush */}
      <ellipse cx="31" cy="61" rx="4" ry="2.5" fill="#e5b6b0" opacity="0.75" />
      <ellipse cx="69" cy="61" rx="4" ry="2.5" fill="#e5b6b0" opacity="0.75" />
      {/* nose + mouth */}
      <path d="M46 61 q4 -2.6 8 0 q-1 4.4 -4 4.4 q-3 0 -4 -4.4 z" fill="#2e2a26" />
      <path d="M50 65 q0 3 0 4 M50 69 q-3 3.5 -6 1 M50 69 q3 3.5 6 1" stroke="#7b746a" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}

function Gorilla() {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* hair tuft */}
      <path d="M44 26 q2 -6 6 -6 q-1 3 0 5 q2 -3 5 -3 q-1 4 -3 6 z" fill="#37332f" />
      {/* ears: low on the sides */}
      <circle cx="21" cy="56" r="8" fill="#4a4540" />
      <circle cx="79" cy="56" r="8" fill="#4a4540" />
      <circle cx="20.5" cy="56" r="4" fill="#7a7169" />
      <circle cx="79.5" cy="56" r="4" fill="#7a7169" />
      {/* head */}
      <ellipse cx="50" cy="52" rx="27" ry="26" fill="#4a4540" />
      {/* face plate: two brow lobes flowing into a rounded jaw */}
      <path
        d="M30 51 q0 -10 9.5 -10 q6 0 10.5 3.5 q4.5 -3.5 10.5 -3.5 q9.5 0 9.5 10 q0 5 -2.5 8.5 q3 10 -6 15.5 q-5.5 3.5 -11.5 3.5 q-6 0 -11.5 -3.5 q-9 -5.5 -6 -15.5 q-2.5 -3.5 -2.5 -8.5 z"
        fill="#a2938a"
      />
      {/* eyes tucked under the brow lobes */}
      <ellipse cx="40.5" cy="51.5" rx="5" ry="4.6" fill="#fff" />
      <ellipse cx="59.5" cy="51.5" rx="5" ry="4.6" fill="#fff" />
      <circle cx="40.8" cy="52" r="2.9" fill="#1c1a16" />
      <circle cx="59.2" cy="52" r="2.9" fill="#1c1a16" />
      <circle cx="41.8" cy="50.8" r="1" fill="#fff" />
      <circle cx="60.2" cy="50.8" r="1" fill="#fff" />
      {/* nose: soft bridge with comma nostrils */}
      <path d="M45.5 62 q-2.5 3 -1 5.5 q1.5 2 3.5 0.5 q1 -3.5 -0.5 -6 q-1 -1 -2 0 z" fill="#6e5f55" />
      <path d="M54.5 62 q2.5 3 1 5.5 q-1.5 2 -3.5 0.5 q-1 -3.5 0.5 -6 q1 -1 2 0 z" fill="#6e5f55" />
      {/* smile */}
      <path d="M43 74 q7 5.5 14 0" stroke="#6e5f55" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {/* cheek shine */}
      <ellipse cx="32.5" cy="63" rx="3.5" ry="2.2" fill="#b8a89e" opacity="0.7" />
      <ellipse cx="67.5" cy="63" rx="3.5" ry="2.2" fill="#b8a89e" opacity="0.7" />
    </svg>
  )
}
