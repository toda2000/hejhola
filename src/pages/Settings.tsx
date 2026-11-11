import { useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { errorMessage } from '../lib/data'
import { setSoundEnabled, soundEnabled } from '../lib/sound'
import { MASCOTS, Mascot } from '../components/Mascot'
import { findVoice, speak, useVoiceAvailable } from '../lib/tts'
import { isSpainVoice } from '../lib/voice-pick'
import { LANGUAGE_NAMES } from '../lib/types'
const VOICE_SAMPLE = { sv: 'Hej! Hur mår du idag?', es: '¡Hola! ¿Cómo estás hoy?' }
export default function Settings() {
  const { session, profile, refreshProfile, signOut } = useAuth()
  const [goal, setGoal] = useState(profile?.daily_goal ?? 30)
  const [sound, setSound] = useState(soundEnabled())
  const [voice, setVoice] = useState(
    localStorage.getItem('hejhola-voice') !== 'off',
  )
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const target = profile?.target_language ?? 'es'
  const voiceReady = useVoiceAvailable(target)
  const deviceVoice = voiceReady ? findVoice(target) : null
  async function save(values: Record<string, unknown>) {
    if (!session || busy) return
    setBusy(true)
    setNotice('')
    try {
      const { error } = await supabase
        .from('profiles')
        .update(values)
        .eq('id', session.user.id)
        .select('id')
        .single()
      if (error) throw error
      await refreshProfile()
      setNotice('Your preferences are saved.')
    } catch (error) {
      setNotice(
        errorMessage(
          error,
          'Could not save. Check your connection and try again.',
        ),
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="studio-page settings-page">
      <div className="page-intro">
        <span className="eyebrow">PREFERENCES</span>
        <h1>Settings</h1>
        <p>Your practice goal, audio and study companion.</p>
      </div>
      <section className="settings-panel">
        <h2>Your daily practice goal</h2>
        <p>
          XP measures completed practice. It is separate from words you have
          learned.
        </p>
        <label htmlFor="daily-goal">Daily practice goal</label>
        <select
          id="daily-goal"
          value={goal}
          onChange={(e) => setGoal(Number(e.target.value))}
        >
          {[10, 20, 30, 50, 100].map((n) => (
            <option value={n} key={n}>
              {n} XP per day
            </option>
          ))}
        </select>
        <button
          className="button primary"
          disabled={busy}
          onClick={() => void save({ daily_goal: goal })}
        >
          Save daily goal
        </button>
      </section>
      <section className="settings-panel">
        <h2>Sound & voice</h2>
        <label className="preference-row">
          Game sound effects
          <input
            type="checkbox"
            checked={sound}
            onChange={(e) => {
              setSound(e.target.checked)
              setSoundEnabled(e.target.checked)
            }}
          />
        </label>
        <label className="preference-row">
          Automatic spoken words
          <input
            type="checkbox"
            checked={voice}
            onChange={(e) => {
              setVoice(e.target.checked)
              localStorage.setItem(
                'hejhola-voice',
                e.target.checked ? 'on' : 'off',
              )
              if (!e.target.checked && 'speechSynthesis' in window)
                speechSynthesis.cancel()
            }}
          />
        </label>
        <p className="voice-notice" role="status">
          {voiceReady === null
            ? 'Checking the voices on this device…'
            : deviceVoice
              ? `${LANGUAGE_NAMES[target]} listening voice on this device: ${deviceVoice.name} (${deviceVoice.lang}).`
              : `This device has no ${LANGUAGE_NAMES[target]} voice, so listening exercises stay silent.`}
          {deviceVoice && target === 'es' && isSpainVoice(deviceVoice) &&
            ' This is a voice from Spain. Add a Latin American Spanish voice in the device’s text-to-speech settings for pronunciation closer to Chile.'}
        </p>
        {deviceVoice && (
          <button
            type="button"
            className="text-link"
            onClick={() => speak(VOICE_SAMPLE[target], target, 0.9, true)}
          >
            Hear this voice
          </button>
        )}
      </section>
      <section className="settings-panel">
        <h2>Your study companion</h2>
        <div className="mascot-options">
          {MASCOTS.map((m) => (
            <button
              key={m.kind}
              disabled={busy}
              className={profile?.mascot === m.kind ? 'selected' : ''}
              onClick={() => void save({ mascot: m.kind })}
            >
              <Mascot kind={m.kind} pose="idle" size={48} />
              <span>{m.name}</span>
            </button>
          ))}
        </div>
      </section>
      {notice && <p role="status">{notice}</p>}
      <button className="button secondary" onClick={() => void signOut()}>
        Sign out
      </button>
    </div>
  )
}
