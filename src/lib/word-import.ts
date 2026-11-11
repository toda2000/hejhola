// Pasted word lists for a collection. A line is either a Swedish - Spanish pair,
// one word or phrase still waiting for its translation, or unusable.
export const MAX_SUGGESTIONS = 40
export const MAX_WORD_LENGTH = 80

export type ImportLine =
  | { kind: 'pair'; sv: string; es: string }
  | { kind: 'single'; text: string }
  | { kind: 'invalid' }

const SEPARATOR = /\t| - |;/
// Lists copied from a worksheet often keep their bullets or numbering.
const BULLET = /^(?:[-•*·–]|\d{1,3}[.)])\s+/u

function parseLine(raw: string): ImportLine {
  const parts = raw.replace(BULLET, '').split(SEPARATOR).map((part) => part.trim())
  if (parts.length === 2 && parts[0] && parts[1]) return { kind: 'pair', sv: parts[0], es: parts[1] }
  const filled = parts.filter(Boolean)
  // "hund -" or "hund;" is a word whose translation was left open.
  if (parts.length <= 2 && filled.length === 1) {
    const text = filled[0].replace(/\s+-$/u, '').trim()
    if (/\p{L}/u.test(text) && text.length <= MAX_WORD_LENGTH) return { kind: 'single', text }
  }
  return { kind: 'invalid' }
}

const lines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean)

export function parseImport(text: string): ImportLine[] {
  return lines(text).map(parseLine)
}

// Distinct words still waiting for a translation, in the order they were pasted.
export function untranslated(text: string): string[] {
  const seen = new Set<string>()
  for (const line of parseImport(text)) if (line.kind === 'single') seen.add(line.text)
  return [...seen]
}

// A suggestion must never break the one-pair-per-line format it is written into.
export function cleanSuggestion(value: string): string {
  return value.replace(/[\t;]/g, ',').replace(/\s+-\s+/g, ', ').replace(/\s+/g, ' ').trim()
}

// Write suggestions back into the list as ordinary pairs so the learner can
// read and correct them before anything is saved. Other lines stay as typed.
export function applyTranslations(text: string, from: 'sv' | 'es', translations: Map<string, string>): string {
  return lines(text)
    .map((raw) => {
      const line = parseLine(raw)
      if (line.kind !== 'single') return raw
      const suggestion = cleanSuggestion(translations.get(line.text) ?? '')
      if (!suggestion) return raw
      return from === 'sv' ? `${line.text} - ${suggestion}` : `${suggestion} - ${line.text}`
    })
    .join('\n')
}
