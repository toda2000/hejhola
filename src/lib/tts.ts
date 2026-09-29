import { useEffect, useState } from 'react'
import type { Language } from './types'

// Browser text-to-speech for the listening games. No API costs, no audio
// files; quality depends on the device's installed voices.

const LANG_TAGS: Record<Language, string> = { sv: 'sv', es: 'es' }
const FULL_TAGS: Record<Language, string> = { sv: 'sv-SE', es: 'es-ES' }

export function findVoice(lang: Language): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(LANG_TAGS[lang]))
  if (matching.length === 0) return null
  // Prefer higher-quality remote voices (Google/Microsoft Online), then any.
  return (
    matching.find((v) => !v.localService) ??
    matching.find((v) => v.default) ??
    matching[0]
  )
}

export function speak(text: string, lang: Language, rate = 0.9, explicit = false): void {
  if (!('speechSynthesis' in window) || (!explicit && localStorage.getItem('hejhola-voice') === 'off')) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  const voice = findVoice(lang)
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang ?? FULL_TAGS[lang]
  utterance.rate = rate
  window.speechSynthesis.speak(utterance)
}

// Voices load asynchronously; null = still checking.
export function useVoiceAvailable(lang: Language): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null)

  useEffect(() => {
    if (!('speechSynthesis' in window)) {
      setAvailable(false)
      return
    }
    const check = () => {
      const voices = window.speechSynthesis.getVoices()
      if (voices.length > 0) setAvailable(findVoice(lang) !== null)
    }
    check()
    window.speechSynthesis.addEventListener('voiceschanged', check)
    const timeout = setTimeout(() => {
      // Some browsers never fire voiceschanged; settle after 2s.
      setAvailable((a) => (a === null ? findVoice(lang) !== null : a))
    }, 2000)
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', check)
      clearTimeout(timeout)
    }
  }, [lang])

  return available
}

export function canSpeak() { return 'speechSynthesis' in window }
