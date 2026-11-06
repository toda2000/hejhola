import { supabase } from './supabase'
import { setStarred } from './focus'
import type { Phrase } from './bakery-phrase'

export function saveSpeakingPhrase(userId: string, phrase: Phrase) {
  return savePracticePhrase(userId, phrase, 'speaking')
}

export async function savePracticePhrase(userId: string, phrase: Phrase, collection: 'speaking' | 'stories') {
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
  const pair = { pack_id: pack.data.id, sv: phrase.sv.trim(), es: phrase.es.trim() }
  const wordWrite = await supabase.from('words').upsert(pair, { onConflict: 'pack_id,sv,es', ignoreDuplicates: true })
  if (wordWrite.error) throw wordWrite.error
  const word = await supabase.from('words').select('id').eq('pack_id', pair.pack_id).eq('sv', pair.sv).eq('es', pair.es).single()
  if (word.error) throw word.error
  await setStarred(userId, word.data.id, true)
  return pack.data.id as string
}
