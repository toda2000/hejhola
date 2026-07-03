export type Expression = 'neutral' | 'happy' | 'sad'
export type BossCharacterKind = 'berit' | 'carmen'

// Pilot: only these two scenarios get a unique illustrated boss. Add an
// entry here once a new character is drawn; everything else stays on the
// generic BossFace until the pattern is rolled out further.
export const BOSS_CHARACTERS: Record<string, BossCharacterKind> = {
  'sv-cafe': 'berit',
  'es-market': 'carmen',
}

const FACES: Record<BossCharacterKind, (expression: Expression) => React.JSX.Element> = {
  berit: Berit,
  carmen: Carmen,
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
