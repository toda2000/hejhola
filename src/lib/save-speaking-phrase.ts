import { supabase } from './supabase'
import { setStarred } from './focus'
import type { Phrase } from './bakery-phrase'
import { answerForms } from './text'

type PracticePhrase = Phrase & { sv_example?: string; es_example?: string }

export function saveSpeakingPhrase(userId: string, phrase: Phrase) {
  return savePracticePhrase(userId, phrase, 'speaking')
}

export async function savePracticePhrase(userId: string, phrase: PracticePhrase, collection: 'speaking' | 'stories') {
  const svAnswers = answerForms(phrase.sv)
  const esAnswers = answerForms(phrase.es)
  if (!svAnswers.length || !esAnswers.length) throw new Error('Both languages need a practice answer.')
  const slug = collection + '-' + userId
  const name = collection === 'stories' ? 'Story vocabulary' : 'Speaking practice'
  // Ignore conflicts, including after an ambiguous network failure, to preserve
  // existing word IDs, edited collection names, schedules and other user settings.
  const packWrite = await supabase.from('packs').upsert({
    slug, owner_id: userId, name, category: 'custom', level: 1,
  }, { onConflict: 'slug', ignoreDuplicates: true })
  if (packWrite.error) throw packWrite.error
  const pack = await supabase.from('packs').select('id').eq('slug', slug).eq('owner_id', userId).single()
  if (pack.error) throw pack.error
  const active = await supabase.from('user_pack_state').upsert({
    user_id: userId, pack_id: pack.data.id, active: true,
  }, { onConflict: 'user_id,pack_id', ignoreDuplicates: true })
  if (active.error) throw active.error
  const pair = { pack_id: pack.data.id, sv: svAnswers[0], es: esAnswers[0] }
  const wordWrite = await supabase.from('words').upsert({
    ...pair, sv_answers: svAnswers, es_answers: esAnswers,
    sv_example: phrase.sv_example, es_example: phrase.es_example,
    learning_note: phrase.sv !== pair.sv || phrase.es !== pair.es ? phrase.sv + ' / ' + phrase.es : null,
  }, { onConflict: 'pack_id,sv,es', ignoreDuplicates: true })
  if (wordWrite.error) throw wordWrite.error
  const word = await supabase.from('words').select('id').eq('pack_id', pair.pack_id).eq('sv', pair.sv).eq('es', pair.es).single()
  if (word.error) throw word.error
  await setStarred(userId, word.data.id, true)
  return pack.data.id as string
}
