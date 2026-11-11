import test from 'node:test'
import assert from 'node:assert/strict'
import { applyTranslations, cleanSuggestion, parseImport, untranslated } from '../src/lib/word-import.ts'

test('pairs keep working with every supported separator', () => {
  assert.deepEqual(parseImport('hund - el perro\nkatt\tel gato\nhus;la casa'), [
    { kind: 'pair', sv: 'hund', es: 'el perro' },
    { kind: 'pair', sv: 'katt', es: 'el gato' },
    { kind: 'pair', sv: 'hus', es: 'la casa' },
  ])
})

test('a line without a translation waits for one instead of being a pair', () => {
  assert.deepEqual(parseImport('  \nfrukost\n1. lunch\n• middag\nkvällsmat -\nen kopp kaffe'), [
    { kind: 'single', text: 'frukost' },
    { kind: 'single', text: 'lunch' },
    { kind: 'single', text: 'middag' },
    { kind: 'single', text: 'kvällsmat' },
    { kind: 'single', text: 'en kopp kaffe' },
  ])
  assert.deepEqual(untranslated('frukost\nhund - el perro\nfrukost\nlunch'), ['frukost', 'lunch'])
})

test('unusable lines stay invalid', () => {
  assert.deepEqual(parseImport('a - b - c\n - \n' + 'x'.repeat(81)).map((line) => line.kind), ['invalid', 'invalid', 'invalid'])
  assert.equal(parseImport('t-shirt - la polera')[0].kind, 'pair')
  assert.deepEqual(parseImport('t-shirt'), [{ kind: 'single', text: 't-shirt' }])
})

test('suggestions are written back as editable pairs in the right direction', () => {
  const list = 'hund - el perro\nfrukost\n2) lunch\nokänt'
  const found = new Map([['frukost', 'el desayuno'], ['lunch', 'el almuerzo'], ['okänt', '']])
  assert.equal(applyTranslations(list, 'sv', found), 'hund - el perro\nfrukost - el desayuno\nlunch - el almuerzo\nokänt')
  assert.equal(applyTranslations('el desayuno', 'es', new Map([['el desayuno', 'frukost']])), 'frukost - el desayuno')
  const filled = parseImport(applyTranslations(list, 'sv', found))
  assert.deepEqual(filled.map((line) => line.kind), ['pair', 'pair', 'pair', 'single'])
})

test('a suggestion cannot break the list format', () => {
  assert.equal(cleanSuggestion(' el auto;  el coche - carro\tx\n'), 'el auto, el coche, carro,x')
  const text = applyTranslations('bil', 'sv', new Map([['bil', 'el auto - el coche; carro']]))
  assert.deepEqual(parseImport(text), [{ kind: 'pair', sv: 'bil', es: 'el auto, el coche, carro' }])
})
