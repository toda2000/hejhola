import { storyConversations } from '../content/story-conversations.ts'
import type { LearningProgress } from './learning'
import type { Language } from './types'

export type StoryChoice = { id: string; startedAt: string }
export type StoryLevel = 'Easy' | 'A little harder'
const easy = new Set(['after-work', 'the-bag', 'last-roll', 'one-more-lemon'])
export const storyLevel = (id: string): StoryLevel => easy.has(id) ? 'Easy' : 'A little harder'
export const journeyKey = (user: string, language: Language) => `hejhola-story-journey:${user}:${language}`
export function readStoryChoice(user: string, language: Language): StoryChoice | null {
  try {
    const item = JSON.parse(localStorage.getItem(journeyKey(user, language)) || 'null')
    return item && storyConversations.some(s => s.id === item.id) && Number.isFinite(Date.parse(item.startedAt)) ? item : null
  } catch { return null }
}
export function startStoryJourney(user: string, language: Language, id: string, restart = false) {
  const previous = readStoryChoice(user, language)
  try { localStorage.setItem(`hejhola-story-level:${user}:${language}`, storyLevel(id)) } catch { /* Optional preference. */ }
  if (previous?.id === id && !restart) return
  try { localStorage.setItem(journeyKey(user, language), JSON.stringify({ id, startedAt: new Date().toISOString() })) } catch { /* Reading still works without browser storage. */ }
}

// New stories rotate by local calendar day. An explicitly started journey stays
// put until its conversation is completed; reloads never cost the learner a place.
export function chooseStory(rows: LearningProgress[], language: Language, day: string, level: StoryLevel, choice: StoryChoice | null) {
  const history = rows.filter(r => r.language === language)
  const spoken = (id: string) => history.find(r => r.kind === 'speaking' && r.content_id === 'story-' + id && r.completed_at)
  if (choice && storyLevel(choice.id) === level && !(spoken(choice.id)?.completed_at && spoken(choice.id)!.completed_at! >= choice.startedAt))
    return { id: choice.id, continuing: true }
  const unfinished = history.filter(r => r.kind === 'story' && !r.completed_at && storyLevel(r.content_id) === level && storyConversations.some(s => s.id === r.content_id))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0]
  if (!choice && unfinished) return { id: unfinished.content_id, continuing: true }
  const pool = storyConversations.filter(s => storyLevel(s.id) === level)
  const unseen = pool.filter(s => !history.some(r => r.content_id === s.id && r.kind === 'story' && r.completed_at) && !spoken(s.id))
  const unreadConversation = pool.filter(s => !spoken(s.id))
  let candidates = unseen.length ? unseen : unreadConversation.length ? unreadConversation : pool
  if (candidates.length > 1 && choice) candidates = candidates.filter(s => s.id !== choice.id)
  const [year, month, date] = day.split('-').map(Number)
  const hash = Math.floor(Date.UTC(year, month - 1, date) / 86400000)
  return { id: candidates[hash % candidates.length].id, continuing: false }
}
