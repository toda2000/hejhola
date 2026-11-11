// Every exercise on the Practice page. `session` is the game_type its completed
// rounds are recorded under; core exercises are always offered.
export interface Exercise {
  path: string
  title: string
  description: string
  kind: 'Recall' | 'Context' | 'Focus' | 'Listening' | 'Play'
  icon: string
  session?: string
  core?: boolean
}

export const exerciseKinds = ['Recall', 'Context', 'Focus', 'Listening', 'Play'] as const

export const exercises: Exercise[] = [
  { path: 'practice/stories', title: 'Stories', description: 'Read a short story with word and sentence translations.', kind: 'Context', icon: 'words', core: true },
  { path: 'practice/interpreter', title: 'Live Interpreter', description: 'Read two-way captions while you talk together.', kind: 'Context', icon: 'chat', core: true },
  { path: 'practice/speaking', title: 'Practice speaking', description: 'Chat freely or speak at a bakery, café or market.', kind: 'Context', icon: 'chat', core: true },
  { path: 'flashcards', title: 'Flashcards', description: 'Review words with spaced repetition.', kind: 'Recall', icon: 'layers', session: 'flashcards', core: true },
  { path: 'games/type', title: 'Write a translation', description: 'Recall the translation without hints.', kind: 'Recall', icon: 'write', session: 'type_translation', core: true },
  { path: 'games/choice', title: 'Multiple choice', description: 'Pick the translation from four options.', kind: 'Recall', icon: 'check', session: 'multiple_choice' },
  { path: 'games/articles', title: 'Articles', description: 'Practise en, ett, el and la.', kind: 'Recall', icon: 'words', session: 'articles' },
  { path: 'games/blank', title: 'Fill the gap', description: 'Complete an example sentence.', kind: 'Context', icon: 'write', session: 'fill_blank' },
  { path: 'games/builder', title: 'Build a sentence', description: 'Arrange phrases in the right order.', kind: 'Context', icon: 'layers', session: 'builder' },
  { path: 'games/boss', title: 'Conversations', description: 'Practise replies at a café, a market and more.', kind: 'Context', icon: 'chat', session: 'boss' },
  { path: 'games/tricky', title: 'Tricky words', description: 'Repeat words you have missed before.', kind: 'Focus', icon: 'target', session: 'tricky' },
  { path: 'games/starred', title: 'Saved words', description: 'Review the words you have starred.', kind: 'Focus', icon: 'target', session: 'starred', core: true },
  { path: 'games/hear', title: 'Listen & choose', description: 'Match a spoken word to its meaning.', kind: 'Listening', icon: 'audio', session: 'hear_pick' },
  { path: 'games/dictation', title: 'Dictation', description: 'Write the word you hear.', kind: 'Listening', icon: 'write', session: 'dictation' },
  { path: 'games/memory', title: 'Memory pairs', description: 'Match pairs across both languages.', kind: 'Play', icon: 'grid', session: 'memory' },
  { path: 'games/scramble', title: 'Letter shuffle', description: 'Rebuild a word from shuffled letters.', kind: 'Play', icon: 'shuffle', session: 'scramble' },
  { path: 'games/blitz', title: 'One-minute sprint', description: 'Answer as many words as you can in 60 seconds.', kind: 'Play', icon: 'bolt', session: 'blitz' },
  { path: 'games/falling', title: 'Falling words', description: 'Choose the meaning before the word lands.', kind: 'Play', icon: 'bolt', session: 'falling' },
  { path: 'games/hangman', title: 'Letter by letter', description: 'Find a word one letter at a time.', kind: 'Play', icon: 'words', session: 'hangman' },
  { path: 'games/rain', title: 'Word rain', description: 'Catch sentence fragments in the right order.', kind: 'Play', icon: 'layers', session: 'rain' },
]

export const RECENT_DAYS = 30

// Core exercises and anything this learner completed recently stay in view;
// the rest move under "More exercises". Nothing is removed or locked.
export function splitExercises(list: Exercise[], recent: Iterable<string>): { shown: Exercise[]; more: Exercise[] } {
  const played = new Set(recent)
  const shown: Exercise[] = []
  const more: Exercise[] = []
  for (const exercise of list)
    (exercise.core || (exercise.session && played.has(exercise.session)) ? shown : more).push(exercise)
  return { shown, more }
}
