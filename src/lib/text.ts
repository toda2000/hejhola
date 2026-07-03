// Answer matching for typing games. Deliberately forgiving: this is a
// vocabulary trainer for two beginners, not an exam.

const ES_ARTICLES = /^(el|la|los|las|un|una|unos|unas)\s+/i
const SV_ARTICLES = /^(en|ett|att)\s+/i
const COMBINING_MARKS = /[̀-ͯ]/g

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[¿?¡!.,]/g, '')
}

export function stripDiacritics(text: string): string {
  return text.normalize('NFD').replace(COMBINING_MARKS, '')
}

function stripArticle(text: string): string {
  return text.replace(ES_ARTICLES, '').replace(SV_ARTICLES, '')
}

export function isAnswerCorrect(input: string, expected: string): boolean {
  const a = stripDiacritics(stripArticle(normalize(input)))
  const b = stripDiacritics(stripArticle(normalize(expected)))
  if (a === b) return true
  // One typo allowed on longer words.
  if (b.length > 5 && levenshtein(a, b) <= 1) return true
  return false
}

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99
  const prev = new Array(b.length + 1).fill(0).map((_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = tmp
    }
  }
  return prev[b.length]
}

// Blank out the word inside its example sentence (case-insensitive).
export function blankSentence(sentence: string, word: string): string {
  const idx = sentence.toLowerCase().indexOf(word.toLowerCase())
  if (idx === -1) return sentence
  return sentence.slice(0, idx) + '_____' + sentence.slice(idx + word.length)
}
