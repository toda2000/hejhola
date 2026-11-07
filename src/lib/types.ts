export type Language = 'sv' | 'es'

export interface Profile {
  id: string
  display_name: string
  target_language: Language | null
  daily_goal: number
  mascot: string | null
}

export interface Pack {
  id: string
  slug: string
  name: string
  category: string
  level: number
  owner_id: string | null
}

export interface Word {
  sv_answers?: string[] | null
  es_answers?: string[] | null
  learning_note?: string | null
  id: string
  pack_id: string
  sv: string
  es: string
  sv_example: string | null
  es_example: string | null
  sv_article: 'en' | 'ett' | null
}

export interface SrsState {
  user_id: string
  word_id: string
  ease: number
  interval_days: number
  reps: number
  lapses: number
  due_at: string
}

export type Grade = 'again' | 'hard' | 'good' | 'easy'

export const LANGUAGE_NAMES: Record<Language, string> = {
  sv: 'Swedish',
  es: 'Spanish',
}
