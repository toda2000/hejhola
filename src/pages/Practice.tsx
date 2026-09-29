import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { useVoiceAvailable } from '../lib/tts'
import { Icon } from '../components/UI'
const games = [
  [
    'flashcards',
    'Flashcards',
    'Remember a word. Make it yours.',
    'Recall',
    '01',
  ],
  [
    'games/type',
    'Write it',
    'Find the translation without hints.',
    'Recall',
    '02',
  ],
  [
    'games/choice',
    'Choose the word',
    'Connect words in both languages.',
    'Recall',
    '03',
  ],
  [
    'games/blank',
    'Fill the gap',
    'Use a word in an everyday sentence.',
    'Context',
    '04',
  ],
  [
    'games/builder',
    'Build a sentence',
    'Get comfortable with word order.',
    'Context',
    '05',
  ],
  [
    'games/boss',
    'Conversations',
    'A café, a market, your next journey.',
    'Context',
    '06',
  ],
  [
    'games/articles',
    'Articles',
    'A little en, ett, el and la practice.',
    'Recall',
    '07',
  ],
  [
    'games/tricky',
    'Tricky words',
    'Give the words you miss another go.',
    'Focus',
    '08',
  ],
  [
    'games/starred',
    'Saved words',
    'Spend time with your personal favorites.',
    'Focus',
    '09',
  ],
  [
    'games/hear',
    'Listen & choose',
    'Listen closely. Find the word.',
    'Listening',
    '10',
  ],
  [
    'games/dictation',
    'Dictation',
    'Write exactly what you hear.',
    'Listening',
    '11',
  ],
  [
    'games/memory',
    'Memory pairs',
    'Two languages. Six little connections.',
    'Play',
    '12',
  ],
  [
    'games/scramble',
    'Letter shuffle',
    'Put a scattered word back together.',
    'Play',
    '13',
  ],
  [
    'games/blitz',
    'One-minute sprint',
    'A quick round when you have a minute.',
    'Play',
    '14',
  ],
  [
    'games/falling',
    'Falling words',
    'Catch the meaning before it lands.',
    'Play',
    '15',
  ],
  [
    'games/hangman',
    'Letter by letter',
    'Find the word, one guess at a time.',
    'Play',
    '16',
  ],
  ['games/rain', 'Word rain', 'Catch the pieces of a sentence.', 'Play', '17'],
]
export default function Practice() {
  const { profile } = useAuth()
  const voice = useVoiceAvailable(profile?.target_language ?? 'es')
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const filtered = games.filter(
    (g) =>
      (category === 'All' || g[3] === category) &&
      `${g[1]} ${g[2]}`.toLowerCase().includes(search.toLowerCase()),
  )
  return (
    <div className="studio-page">
      <div className="page-intro">
        <span className="eyebrow">YOUR PRACTICE ROOM</span>
        <h1>Find your rhythm.</h1>
        <p>
          A few words, a real conversation, or a little friendly competition.
        </p>
      </div>
      <div className="practice-tools">
        <div className="filter-tabs" aria-label="Filter exercises">
          {['All', 'Recall', 'Context', 'Focus', 'Listening', 'Play'].map(
            (c) => (
              <button
                key={c}
                className={category === c ? 'selected' : ''}
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
              >
                {c}
              </button>
            ),
          )}
        </div>
        <input
          aria-label="Search exercises"
          placeholder="Find an exercise…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="practice-grid">
        {filtered.map(([path, title, description, kind, number]) => (
          <Link
            to={'/' + path}
            key={path}
            className={`exercise-card kind-${kind.toLowerCase()}`}
          >
            <div className="exercise-card-top">
              <span>{number}</span>
              <span>{kind}</span>
            </div>
            <Icon
              name={
                kind === 'Listening'
                  ? 'audio'
                  : kind === 'Context'
                    ? 'together'
                    : 'practice'
              }
              size={30}
            />
            <h2>{title}</h2>
            <p>{description}</p>
            <span className="exercise-arrow">
              <Icon name="arrow" />
            </span>
            {kind === 'Listening' && voice === false && (
              <small>A voice for this language is needed.</small>
            )}
          </Link>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="empty-copy">
          No exercises match. Try another word or category.
        </p>
      )}
    </div>
  )
}
