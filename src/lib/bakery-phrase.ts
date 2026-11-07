import type { Turn } from './bakery-call'
import type { Language } from './types'

export type Phrase = { es: string; sv: string }

// Open conversation can use any vocabulary. Offer verbatim transcript sentences
// for selection rather than limiting recaps to shopping phrases or sentence starters.
export function conversationPhrases(turns: Turn[]): Turn[] {
  return turns.flatMap(turn => (turn.text.match(/[¡¿]?[^.!?¡¿]+[.!?]?/gu) ?? [])
    .map(text => ({ speaker: turn.speaker, text: text.trim() }))
    .filter(turn => turn.text.split(/\s+/u).length >= 2))
}

export function chooseSpeakingPhrase(turns: Turn[], language: Language): Phrase | null {
  if (language === 'es') return chooseBakeryPhrase(turns)
  let best: Phrase | null = null
  let bestScore = -1
  for (const { speaker, text } of turns) {
    for (const raw of text.match(/[^.!?]+[.!?]?/gu) ?? []) {
      const line = raw.trim()
      // Save only recognisable Swedish turns, not Spanish/English requests for help.
      if (!/^(?:hej[,!]?\s+)?(?:jag|kan (?:jag|du)|skulle|får jag|vad|vill du|hur mycket|det|en|ett|två|tre|fyra|prata|lite|tack)(?=\s|[,.!?]|$)/iu.test(line)
        || /\b(?:cómo|como se dice|how|quiero|spanska|engelska)\b/iu.test(line)) continue
      const score = (speaker === 'You' ? 10 : 0) + (/^(?:jag|kan jag|skulle|får jag)/iu.test(line) ? 2 : 0)
      if (score >= bestScore) { best = { sv: line, es: '' }; bestScore = score }
    }
  }
  return best
}
const quantities: Record<string, string> = { una: 'en', dos: 'två', tres: 'tre', cuatro: 'fyra', cinco: 'fem', seis: 'sex' }
const expressions: [RegExp, string][] = [
  [/¿?cuánto (?:es|cuesta)\b\??/iu, 'Hur mycket kostar det?'],
  [/más lento,? por favor/iu, 'Lite långsammare, tack'],
  [/con tarjeta,? por favor/iu, 'Med kort, tack'],
  [/para llevar/iu, 'För att ta med'],
  [/eso (?:es todo|sería todo)/iu, 'Det var allt'],
  [/¿?algo más\??/iu, 'Något mer?'],
]

// Every proposed Spanish string is a slice of a completed transcript. A free-form
// line stays verbatim and the learner can supply its Swedish cue before saving.
export function chooseBakeryPhrase(turns: Turn[]): Phrase | null {
  let best: Phrase | null = null
  let bestScore = -1
  function consider(score: number, es: string, sv: string) {
    if (score >= bestScore) {
      bestScore = score
      best = { es, sv }
    }
  }
  for (const { speaker, text } of turns) {
    const bonus = speaker === 'You' ? 1 : 0
    const order = text.match(/\b(quiero |me da |me das )?(una|dos|tres|cuatro|cinco|seis) (marraquetas?|hallullas?)\b(,? por favor)?/iu)
    if (order) {
      const verb = order[1]?.trim().toLowerCase()
      const prefix = verb === 'quiero' ? 'Jag vill ha ' : verb ? 'Kan jag få ' : ''
      const quantity = quantities[order[2].toLowerCase()]
      const roll = order[2].toLowerCase() === 'una' ? 'fralla' : 'frallor'
      consider(12 + bonus, order[0], prefix + quantity + ' ' + roll + (order[4] ? ', tack' : ''))
    }
    for (const [pattern, sv] of expressions) {
      const found = text.match(pattern)
      if (found) consider(6 + bonus, found[0], sv)
    }
    const opening = text.match(/¿?qué te doy\??/iu)
    if (opening) consider(2, opening[0], 'Vad får det lov att vara?')
    const lines = text.match(/[¡¿]?[^.!?¡¿]+[.!?]?/gu) || []
    for (const raw of lines) {
      const line = raw.trim()
      if (!line || line === opening?.[0]) continue
      // Prefer a useful free-form Spanish order over recapping the greeting.
      if (/^(?:[¿¡])?(?:quiero|quisiera|me gustaría|tiene[n]?|cuánto|puedo|puede[s]?|prefiero)\b/iu.test(line)
        && !/\b(how|what|say|hur|säger|heter)\b/iu.test(line)) consider(3 + bonus, line, '')
      else if (speaker !== 'You' && line.length > 5 && !opening) consider(0, line, '')
    }
  }
  return best
}
