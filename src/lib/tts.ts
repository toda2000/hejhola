import { useEffect, useState } from 'react'
import type { Language } from './types'
import { pickVoice } from './voice-pick'

// Browser text-to-speech for the listening games. No API costs, no audio
// files; quality depends on the device's installed voices.

// Used only until the device has reported its voices; a listed voice always
// wins over this tag. es-MX asks for a Latin American voice rather than Spain's.
const FULL_TAGS: Record<Language, string> = { sv: 'sv-SE', es: 'es-MX' }

export function findVoice(lang: Language): SpeechSynthesisVoice | null {
  if (!('speechSynthesis' in window)) return null
  return pickVoice(window.speechSynthesis.getVoices(), lang)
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
