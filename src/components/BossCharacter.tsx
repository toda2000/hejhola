export type Expression = 'neutral' | 'happy' | 'sad'
export type BossCharacterKind = 'berit' | 'carmen' | 'kent' | 'kerstin' | 'gosta' | 'paco' | 'trini' | 'toni'

// Every scenario now has its own illustrated boss.
export const BOSS_CHARACTERS: Record<string, BossCharacterKind> = {
  'sv-cafe': 'berit',
  'sv-grocery': 'kent',
  'sv-train': 'kerstin',
  'sv-smalltalk': 'gosta',
  'es-market': 'carmen',
  'es-cafe': 'paco',
  'es-train': 'trini',
  'es-smalltalk': 'toni',
}

const FACES: Record<BossCharacterKind, (expression: Expression) => React.JSX.Element> = {
  berit: Berit,
  carmen: Carmen,
  kent: Kent,
  kerstin: Kerstin,
  gosta: Gosta,
  paco: Paco,
  trini: Trini,
  toni: Toni,
}

// Same idiom as Mascot: pure SVG, expression swaps the eyes/brows/mouth,
// the wrapper takes the same pop/shake animation classes BossFace uses.
export function BossCharacter({
  kind,
  expression,
  size = 56,
}: {
  kind: BossCharacterKind
  expression: Expression
  size?: number
}) {
  const animationClass =
    expression === 'happy' ? 'animate-boss-happy' : expression === 'sad' ? 'animate-boss-sad' : ''
  const Face = FACES[kind]
  return (
    <div className={animationClass} style={{ width: size, height: size }} aria-hidden>
      {Face(expression)}
    </div>
  )
}

function Eyes({ expression, cx1, cx2, cy }: { expression: Expression; cx1: number; cx2: number; cy: number }) {
  if (expression === 'happy') {
    return (
      <>
        <path d={`M${cx1 - 4} ${cy} Q${cx1} ${cy - 3.5} ${cx1 + 4} ${cy}`} stroke="#2b2016" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d={`M${cx2 - 4} ${cy} Q${cx2} ${cy - 3.5} ${cx2 + 4} ${cy}`} stroke="#2b2016" strokeWidth="2" fill="none" strokeLinecap="round" />
      </>
    )
  }
  return (
    <>
      <circle cx={cx1} cy={cy} r="3.4" fill="#2b2016" />
      <circle cx={cx2} cy={cy} r="3.4" fill="#2b2016" />
      <circle cx={cx1 + 1.1} cy={cy - 1.1} r="1.1" fill="#fff" />
      <circle cx={cx2 + 1.1} cy={cy - 1.1} r="1.1" fill="#fff" />
      {expression === 'sad' && (
        <>
          <path d={`M${cx1 - 5} ${cy - 6} L${cx1 + 2} ${cy - 4}`} stroke="#2b2016" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d={`M${cx2 + 5} ${cy - 6} L${cx2 - 2} ${cy - 4}`} stroke="#2b2016" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}
    </>
  )
}

function Mouth({ expression, cx, cy }: { expression: Expression; cx: number; cy: number }) {
  if (expression === 'happy') {
    return <path d={`M${cx - 8} ${cy} Q${cx} ${cy + 8} ${cx + 8} ${cy}`} stroke="#8a4a2f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  }
  if (expression === 'sad') {
    return <path d={`M${cx - 7} ${cy + 4} Q${cx} ${cy - 3} ${cx + 7} ${cy + 4}`} stroke="#8a4a2f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  }
  return <path d={`M${cx - 5} ${cy} Q${cx} ${cy + 3} ${cx + 5} ${cy}`} stroke="#8a4a2f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
}

function Berit(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* hair, bun */}
      <circle cx="50" cy="15" r="9" fill="#8a4a2f" />
      <path d="M22 48 Q19 22 42 18 Q31 28 27 52 Q24 52 22 48 z" fill="#8a4a2f" />
      <path d="M78 48 Q81 22 58 18 Q69 28 73 52 Q76 52 78 48 z" fill="#8a4a2f" />
      <path d="M31 26 Q50 14 69 26 Q59 20 50 20 Q41 20 31 26 z" fill="#8a4a2f" />
      {/* ears */}
      <ellipse cx="24" cy="55" rx="4" ry="6" fill="#f0c39e" />
      <ellipse cx="76" cy="55" rx="4" ry="6" fill="#f0c39e" />
      {/* face */}
      <ellipse cx="50" cy="54" rx="25" ry="24" fill="#f0c39e" />
      {/* blush */}
      <ellipse cx="33" cy="61" rx="4.5" ry="3" fill="#e8a89a" opacity="0.7" />
      <ellipse cx="67" cy="61" rx="4.5" ry="3" fill="#e8a89a" opacity="0.7" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={49} />
      <Mouth expression={expression} cx={50} cy={62} />
      {/* apron strap */}
      <path d="M28 78 Q50 85 72 78 L72 88 Q50 94 28 88 z" fill="#5a7a63" />
    </svg>
  )
}

function Carmen(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* gray hair wisps */}
      <path d="M23 50 Q21 34 30 26 Q26 38 27 52 z" fill="#c9c3bd" />
      <path d="M77 50 Q79 34 70 26 Q74 38 73 52 z" fill="#c9c3bd" />
      {/* ears + hoops */}
      <ellipse cx="24" cy="56" rx="4" ry="6" fill="#d9a06e" />
      <ellipse cx="76" cy="56" rx="4" ry="6" fill="#d9a06e" />
      <circle cx="24" cy="62" r="2.2" fill="none" stroke="#d4af37" strokeWidth="1.5" />
      <circle cx="76" cy="62" r="2.2" fill="none" stroke="#d4af37" strokeWidth="1.5" />
      {/* face */}
      <ellipse cx="50" cy="55" rx="25" ry="24" fill="#d9a06e" />
      {/* blush */}
      <ellipse cx="33" cy="62" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      <ellipse cx="67" cy="62" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      {/* headscarf */}
      <path d="M20 46 Q24 16 50 14 Q76 16 80 46 Q68 32 50 32 Q32 32 20 46 z" fill="#c1502e" />
      <path d="M50 14 Q58 10 64 16 Q58 15 53 17 z" fill="#e0733f" />
      <circle cx="50" cy="14" r="3.5" fill="#e0733f" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={50} />
      {/* reading glasses */}
      <circle cx="41" cy="50" r="6.5" fill="none" stroke="#5a534a" strokeWidth="1.6" />
      <circle cx="59" cy="50" r="6.5" fill="none" stroke="#5a534a" strokeWidth="1.6" />
      <path d="M47.5 50 L52.5 50" stroke="#5a534a" strokeWidth="1.6" />
      <Mouth expression={expression} cx={50} cy={63} />
    </svg>
  )
}

function Kent(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* short combed hair */}
      <path d="M25 40 Q28 17 50 16 Q72 17 75 40 Q71 27 50 25 Q29 27 25 40 z" fill="#6b4a2f" />
      {/* ears */}
      <ellipse cx="24" cy="55" rx="4" ry="6" fill="#f0c39e" />
      <ellipse cx="76" cy="55" rx="4" ry="6" fill="#f0c39e" />
      {/* face */}
      <ellipse cx="50" cy="54" rx="25" ry="24" fill="#f0c39e" />
      {/* blush */}
      <ellipse cx="33" cy="61" rx="4.5" ry="3" fill="#e8a89a" opacity="0.6" />
      <ellipse cx="67" cy="61" rx="4.5" ry="3" fill="#e8a89a" opacity="0.6" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={49} />
      <Mouth expression={expression} cx={50} cy={62} />
      {/* store polo collar + name tag */}
      <path d="M28 78 Q50 86 72 78 L72 90 Q50 96 28 90 z" fill="#4a8a6a" />
      <circle cx="60" cy="83" r="2" fill="#e0c85a" />
    </svg>
  )
}

function Kerstin(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* silver hair wisps under the cap */}
      <path d="M23 48 Q22 34 30 30 Q26 40 25 52 z" fill="#c9c3bd" />
      <path d="M77 48 Q78 34 70 30 Q74 40 75 52 z" fill="#c9c3bd" />
      {/* conductor's cap */}
      <path d="M27 33 Q30 15 50 15 Q70 15 73 33 Q72 25 50 23 Q28 25 27 33 z" fill="#1f2d4a" />
      <ellipse cx="50" cy="33" rx="25" ry="4.5" fill="#16213a" />
      <circle cx="50" cy="25" r="3" fill="#d4af37" />
      {/* ears */}
      <ellipse cx="24" cy="55" rx="4" ry="6" fill="#e8b894" />
      <ellipse cx="76" cy="55" rx="4" ry="6" fill="#e8b894" />
      {/* face */}
      <ellipse cx="50" cy="55" rx="25" ry="24" fill="#e8b894" />
      {/* blush */}
      <ellipse cx="33" cy="62" rx="4.5" ry="3" fill="#e8a89a" opacity="0.6" />
      <ellipse cx="67" cy="62" rx="4.5" ry="3" fill="#e8a89a" opacity="0.6" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={50} />
      <Mouth expression={expression} cx={50} cy={63} />
      {/* navy collar */}
      <path d="M28 79 Q50 87 72 79 L72 91 Q50 97 28 91 z" fill="#1f2d4a" />
    </svg>
  )
}

function Gosta(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* balding, gray hair at the sides only */}
      <path d="M23 46 Q20 30 28 24 Q24 34 25 50 z" fill="#b5b0a8" />
      <path d="M77 46 Q80 30 72 24 Q76 34 75 50 z" fill="#b5b0a8" />
      <path d="M30 27 Q50 21 70 27 Q68 33 50 31 Q32 33 30 27 z" fill="#b5b0a8" opacity="0.55" />
      {/* ears */}
      <ellipse cx="24" cy="55" rx="4" ry="6" fill="#eab98f" />
      <ellipse cx="76" cy="55" rx="4" ry="6" fill="#eab98f" />
      {/* face */}
      <ellipse cx="50" cy="55" rx="25" ry="24" fill="#eab98f" />
      {/* blush */}
      <ellipse cx="33" cy="62" rx="4.5" ry="3" fill="#e8a89a" opacity="0.6" />
      <ellipse cx="67" cy="62" rx="4.5" ry="3" fill="#e8a89a" opacity="0.6" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={50} />
      <Mouth expression={expression} cx={50} cy={64} />
      {/* mustache */}
      <path d="M41 58 Q50 61.5 59 58 Q54 56.5 50 57.5 Q46 56.5 41 58 z" fill="#9a958c" />
      {/* cardigan collar */}
      <path d="M28 79 Q50 87 72 79 L72 91 Q50 97 28 91 z" fill="#a67c3d" />
    </svg>
  )
}

function Paco(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* dark side-parted hair */}
      <path d="M24 42 Q26 18 50 17 Q74 18 76 42 Q70 27 50 25 Q30 27 24 42 z" fill="#2b241f" />
      {/* ears */}
      <ellipse cx="24" cy="55" rx="4" ry="6" fill="#d9a06e" />
      <ellipse cx="76" cy="55" rx="4" ry="6" fill="#d9a06e" />
      {/* face */}
      <ellipse cx="50" cy="54" rx="25" ry="24" fill="#d9a06e" />
      {/* blush */}
      <ellipse cx="33" cy="61" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      <ellipse cx="67" cy="61" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={49} />
      <Mouth expression={expression} cx={50} cy={62} />
      {/* white shirt collar + bow tie */}
      <path d="M30 78 Q50 84 70 78 L70 90 Q50 96 30 90 z" fill="#f5f0e6" />
      <path d="M42 80 L50 84 L58 80 L58 88 L50 84 L42 88 z" fill="#1a1a1a" />
      <circle cx="50" cy="84" r="2" fill="#1a1a1a" />
    </svg>
  )
}

function Trini(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* dark hair framing the face + ponytail hint */}
      <path d="M23 46 Q22 20 50 18 Q78 20 77 46 Q72 26 50 25 Q28 26 23 46 z" fill="#2b1f16" />
      <ellipse cx="80" cy="40" rx="5" ry="10" fill="#2b1f16" />
      {/* hairband */}
      <path d="M25 30 Q50 22 75 30 L75 35 Q50 27 25 35 z" fill="#c1364a" />
      {/* ears */}
      <ellipse cx="24" cy="55" rx="4" ry="6" fill="#e0a877" />
      <ellipse cx="76" cy="55" rx="4" ry="6" fill="#e0a877" />
      {/* face */}
      <ellipse cx="50" cy="54" rx="25" ry="24" fill="#e0a877" />
      {/* blush */}
      <ellipse cx="33" cy="61" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      <ellipse cx="67" cy="61" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={49} />
      <Mouth expression={expression} cx={50} cy={62} />
      {/* navy blazer collar */}
      <path d="M28 78 Q50 86 72 78 L72 90 Q50 96 28 90 z" fill="#1f2d4a" />
    </svg>
  )
}

function Toni(expression: Expression) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      {/* hair wisps under the cap */}
      <path d="M27 40 Q26 30 32 26 Q28 34 27 44 z" fill="#2b2822" />
      <path d="M73 40 Q74 30 68 26 Q72 34 73 44 z" fill="#2b2822" />
      {/* flat driver's cap, angled brim */}
      <ellipse cx="50" cy="28" rx="27" ry="14" fill="#3a3530" />
      <ellipse cx="46" cy="34" rx="30" ry="6" fill="#2b2822" />
      {/* ears */}
      <ellipse cx="24" cy="55" rx="4" ry="6" fill="#d9a06e" />
      <ellipse cx="76" cy="55" rx="4" ry="6" fill="#d9a06e" />
      {/* face */}
      <ellipse cx="50" cy="55" rx="25" ry="24" fill="#d9a06e" />
      {/* blush */}
      <ellipse cx="33" cy="62" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      <ellipse cx="67" cy="62" rx="4.5" ry="3" fill="#c9704f" opacity="0.6" />
      <Eyes expression={expression} cx1={41} cx2={59} cy={50} />
      <Mouth expression={expression} cx={50} cy={63} />
      {/* plain collar */}
      <path d="M28 79 Q50 87 72 79 L72 91 Q50 97 28 91 z" fill="#5a5a5a" />
    </svg>
  )
}
