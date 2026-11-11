import type { Language } from './types'

// Device voices differ per phone and browser. Spanish practice here is Chilean,
// so a Latin American voice beats a Castilian one whenever the device has one.
const PREFERRED: Record<Language, string[]> = {
  es: ['es-cl', 'es-419', 'es-mx', 'es-us'],
  sv: ['sv-se'],
}
const LAST: Record<Language, string[]> = { es: ['es-es'], sv: [] }

export interface VoiceLike {
  lang: string
  localService?: boolean
  default?: boolean
}

// Android reports es_CL; other platforms report es-CL.
const tag = (voice: VoiceLike) => voice.lang.toLowerCase().replace(/_/g, '-')
const within = (value: string, prefix: string) => value === prefix || value.startsWith(prefix + '-')

// Lower is better: preferred regions in order, then any other region,
// then a voice with no region, then the regions listed in LAST.
export function voiceRank(voice: VoiceLike, lang: Language): number {
  const value = tag(voice)
  const preferred = PREFERRED[lang].findIndex((region) => within(value, region))
  if (preferred >= 0) return preferred
  if (LAST[lang].some((region) => within(value, region))) return PREFERRED[lang].length + 2
  return PREFERRED[lang].length + (value === lang ? 1 : 0)
}

export function pickVoice<T extends VoiceLike>(voices: T[], lang: Language): T | null {
  const matching = voices.filter((voice) => within(tag(voice), lang))
  if (matching.length === 0) return null
  const best = Math.min(...matching.map((voice) => voiceRank(voice, lang)))
  const region = matching.filter((voice) => voiceRank(voice, lang) === best)
  // Within a region keep the earlier rule: online voices usually sound better.
  return region.find((voice) => !voice.localService) ?? region.find((voice) => voice.default) ?? region[0]
}

export function isSpainVoice(voice: VoiceLike): boolean {
  return within(tag(voice), 'es-es')
}
