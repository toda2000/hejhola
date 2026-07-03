// Synthesized game sounds via the Web Audio API. No audio files, a few
// milliseconds of oscillator each. All calls no-op when muted.

const STORAGE_KEY = 'hejhola-sound'
let ctx: AudioContext | null = null

export function soundEnabled(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== 'off'
}

export function setSoundEnabled(on: boolean): void {
  localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off')
}

function ensureContext(): AudioContext | null {
  if (!('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, startInMs: number, durationMs: number, type: OscillatorType = 'sine', peak = 0.12): void {
  const audio = ensureContext()
  if (!audio) return
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  const start = audio.currentTime + startInMs / 1000
  const end = start + durationMs / 1000
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(peak, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, end)
  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(start)
  osc.stop(end)
}

export function playCorrect(): void {
  if (!soundEnabled()) return
  tone(660, 0, 90)
  tone(880, 70, 130)
}

export function playWrong(): void {
  if (!soundEnabled()) return
  tone(196, 0, 160, 'triangle', 0.1)
}

export function playFanfare(): void {
  if (!soundEnabled()) return
  tone(523, 0, 120)
  tone(659, 110, 120)
  tone(784, 220, 120)
  tone(1047, 330, 260)
}
