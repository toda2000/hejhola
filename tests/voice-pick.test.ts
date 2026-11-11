import test from 'node:test'
import assert from 'node:assert/strict'
import { isSpainVoice, pickVoice } from '../src/lib/voice-pick.ts'

const voice = (lang: string, extra: { localService?: boolean; default?: boolean } = {}) => ({ lang, localService: true, ...extra })

test('a Chilean voice wins over every other Spanish voice', () => {
  const voices = [voice('es-ES', { localService: false }), voice('es-MX'), voice('es-CL'), voice('en-US')]
  assert.equal(pickVoice(voices, 'es')?.lang, 'es-CL')
})

test('Latin American voices come before Spain, which is the last resort', () => {
  assert.equal(pickVoice([voice('es-ES', { localService: false, default: true }), voice('es-US')], 'es')?.lang, 'es-US')
  assert.equal(pickVoice([voice('es-ES'), voice('es-AR')], 'es')?.lang, 'es-AR')
  assert.equal(pickVoice([voice('es-ES'), voice('es')], 'es')?.lang, 'es')
  assert.equal(pickVoice([voice('es-MX'), voice('es-419')], 'es')?.lang, 'es-419')
  const spain = pickVoice([voice('es-ES')], 'es')
  assert.equal(spain?.lang, 'es-ES')
  assert.equal(isSpainVoice(spain!), true)
  assert.equal(isSpainVoice(voice('es-CL')), false)
})

test('Android underscore tags and mixed case are understood', () => {
  assert.equal(pickVoice([voice('es_ES'), voice('es_cl')], 'es')?.lang, 'es_cl')
  assert.equal(isSpainVoice(voice('es_ES')), true)
})

test('within one region an online voice is preferred, then the default', () => {
  const online = voice('es-MX', { localService: false })
  assert.equal(pickVoice([voice('es-MX'), online], 'es'), online)
  const preferred = voice('es-MX', { default: true })
  assert.equal(pickVoice([voice('es-MX'), preferred], 'es'), preferred)
})

test('Swedish prefers Sweden and other languages are never used', () => {
  assert.equal(pickVoice([voice('sv-FI'), voice('sv-SE')], 'sv')?.lang, 'sv-SE')
  assert.equal(pickVoice([voice('sv-FI')], 'sv')?.lang, 'sv-FI')
  assert.equal(pickVoice([voice('en-US'), voice('et-EE'), voice('eu-ES')], 'es'), null)
  assert.equal(pickVoice([], 'sv'), null)
})
