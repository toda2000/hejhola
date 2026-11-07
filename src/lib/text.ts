const ES_ARTICLES = /^(el|la|los|las|un|una|unos|unas)\s+/i
const SV_ARTICLES = /^(en|ett|att)\s+/i
export type AnswerMatch = 'correct' | 'close' | 'wrong'
export function normalize(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .trim()
    .replace(/[¿?¡!.,“”„«»"]/g, '')
    .replace(/\s+/g, ' ')
}
// Arcade letter games use this; answer checking preserves å, ä, ö and ñ.
export function stripDiacritics(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}
function withoutArticle(text: string): string {
  return text.replace(ES_ARTICLES, '').replace(SV_ARTICLES, '')
}
export function matchAnswer(
  input: string,
  expected: string,
  strict = false,
  alternatives: string[] = [],
): AnswerMatch {
  const candidates = strict ? [expected] : [...answerForms(expected), ...alternatives]
  const matches = candidates.map(candidate => matchSingle(input, candidate, strict))
  return matches.includes('correct') ? 'correct' : matches.includes('close') ? 'close' : 'wrong'
}

// Older vocabulary stored slash-separated alternatives and explanatory notes inline.
export function answerForms(text: string): string[] {
  return text.split(/\s+\/\s+/u).map(part => part.replace(/\s+\([^()]*\)\s*$/u, '').trim()).filter(Boolean)
}

function matchSingle(input: string, expected: string, strict: boolean): AnswerMatch {
  const a = normalize(input),
    b = normalize(expected)
  if (a === b) return 'correct'
  if (!strict && a === withoutArticle(b)) return 'correct'
  if (withoutArticle(a) === withoutArticle(b)) return 'close'
  if (stripDiacritics(withoutArticle(a)) === stripDiacritics(withoutArticle(b)))
    return 'close'
  if (b.length > 5 && levenshtein(a, b) === 1) return 'close'
  return 'wrong'
}
export function isAnswerCorrect(input: string, expected: string): boolean {
  return matchAnswer(input, expected) === 'correct'
}
export function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      prev[j] = Math.min(
        prev[j] + 1,
        prev[j - 1] + 1,
        diag + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      diag = tmp
    }
  }
  return prev[b.length]
}
export function blankSentence(sentence: string, word: string): string {
  for (const variant of [word, withoutArticle(word)]) {
    const escaped = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const result = sentence.replace(
      new RegExp(`(^|[^\\p{L}\\p{N}])(${escaped})(?=$|[^\\p{L}\\p{N}])`, 'iu'),
      '$1_____',
    )
    if (result !== sentence) return result
  }
  return sentence
}
export function isSentenceCorrect(
  attempt: string[],
  expected: string[],
  alternatives: string[][] = [],
): boolean {
  const value = normalize(attempt.join(' '))
  return [expected, ...alternatives].some(
    (chunks) => normalize(chunks.join(' ')) === value,
  )
}
