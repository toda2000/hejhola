import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { useVoiceAvailable } from '../lib/tts'
import { Icon } from '../components/UI'

const games = [
  ['practice/stories', 'Stories', 'Read a short story with word and sentence translations.', 'Context', 'words'],
  ['practice/interpreter', 'Live Interpreter', 'Read two-way captions while you talk together.', 'Context', 'chat'],
  ['practice/speaking', 'Practice speaking', 'Speak at a Chilean bakery, café or market · 3 minutes.', 'Context', 'chat'],
  [
    'flashcards',
    'Flashcards',
    'Review words with spaced repetition.',
    'Recall',
    'layers',
  ],
  [
    'games/type',
    'Write a translation',
    'Recall the translation without hints.',
    'Recall',
    'write',
  ],
  [
    'games/choice',
    'Multiple choice',
    'Pick the translation from four options.',
    'Recall',
    'check',
  ],
  [
    'games/articles',
    'Articles',
    'Practise en, ett, el and la.',
    'Recall',
    'words',
  ],
  [
    'games/blank',
    'Fill the gap',
    'Complete an example sentence.',
    'Context',
    'write',
  ],
  [
    'games/builder',
    'Build a sentence',
    'Arrange phrases in the right order.',
    'Context',
    'layers',
  ],
  [
    'games/boss',
    'Conversations',
    'Practise replies at a café, a market and more.',
    'Context',
    'chat',
  ],
  [
    'games/tricky',
    'Tricky words',
    'Repeat words you have missed before.',
    'Focus',
    'target',
  ],
  [
    'games/starred',
    'Saved words',
    'Review the words you have starred.',
    'Focus',
    'target',
  ],
  [
    'games/hear',
    'Listen & choose',
    'Match a spoken word to its meaning.',
    'Listening',
    'audio',
  ],
  [
    'games/dictation',
    'Dictation',
    'Write the word you hear.',
    'Listening',
    'write',
  ],
  [
    'games/memory',
    'Memory pairs',
    'Match pairs across both languages.',
    'Play',
    'grid',
  ],
  [
    'games/scramble',
    'Letter shuffle',
    'Rebuild a word from shuffled letters.',
    'Play',
    'shuffle',
  ],
  [
    'games/blitz',
    'One-minute sprint',
    'Answer as many words as you can in 60 seconds.',
    'Play',
    'bolt',
  ],
  [
    'games/falling',
    'Falling words',
    'Choose the meaning before the word lands.',
    'Play',
    'bolt',
  ],
  [
    'games/hangman',
    'Letter by letter',
    'Find a word one letter at a time.',
    'Play',
    'words',
  ],
  [
    'games/rain',
    'Word rain',
    'Catch sentence fragments in the right order.',
    'Play',
    'layers',
  ],
]
const categories = ['Recall', 'Context', 'Focus', 'Listening', 'Play']
export default function Practice() {
  const { profile } = useAuth()
  const voice = useVoiceAvailable(profile?.target_language ?? 'es')
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const filtered = games.filter(
    (g) =>
      (g[0] !== 'practice/speaking' || profile?.target_language === 'es') &&
      (category === 'All' || g[3] === category) &&
      (g[1] + ' ' + g[2]).toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <div className="studio-page">
      <div className="page-heading">
        <div>
          <p className="page-kicker">EXERCISES</p>
          <h1>Practice</h1>
          <p>Choose what you want to work on.</p>
        </div>
        <Link className="button primary" to="/flashcards">
          <Icon name="layers" size={18} />
          Start a review
        </Link>
      </div>
      <div className="practice-tools">
        <div className="filter-tabs" aria-label="Filter exercises">
          {['All', ...categories].map((c) => (
            <button
              key={c}
              className={category === c ? 'selected' : ''}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
            >
              {c}
            </button>
          ))}
        </div>
        <label className="exercise-search">
          <Icon name="search" size={18} />
          <input
            aria-label="Search exercises"
            placeholder="Search exercises"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <p className="exercise-count" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? 'exercise' : 'exercises'}
      </p>
      {categories.map((kind) => {
        const rows = filtered.filter((g) => g[3] === kind)
        return rows.length ? (
          <section
            key={kind}
            className="exercise-group"
            data-kind={kind}
            aria-label={kind + ' exercises'}
          >
            <h2>{kind}</h2>
            <div className="exercise-list">
              {rows.map(([path, title, description, , icon]) => (
                <Link to={'/' + path} key={path} className="exercise-row">
                  <span className="exercise-icon">
                    <Icon name={icon} size={23} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <small>{description}</small>
                    {kind === 'Listening' && voice === false && (
                      <small className="voice-notice">
                        A voice for this language is needed.
                      </small>
                    )}
                  </span>
                  <Icon name="chevron" size={18} />
                </Link>
              ))}
            </div>
          </section>
        ) : null
      })}
      {!filtered.length && (
        <p className="empty-copy">
          No exercises match. Try another word or category.
        </p>
      )}
    </div>
  )
}
