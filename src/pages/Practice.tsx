import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { useVoiceAvailable } from '../lib/tts'
import { Icon } from '../components/UI'
import { RECENT_DAYS, exerciseKinds, exercises, splitExercises } from '../content/exercises'
import type { Exercise } from '../content/exercises'

// The last known list keeps the page steady while the fresh one loads.
const recentKey = (user: string) => 'hejhola-recent-games:' + user
function readRecent(user: string | undefined): string[] | null {
  if (!user) return null
  try {
    const value = JSON.parse(localStorage.getItem(recentKey(user)) || 'null')
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : null
  } catch {
    return null
  }
}

function ExerciseGroups({ rows, voice }: { rows: Exercise[]; voice: boolean | null }) {
  return (
    <>
      {exerciseKinds.map((kind) => {
        const group = rows.filter((exercise) => exercise.kind === kind)
        return group.length ? (
          <section
            key={kind}
            className="exercise-group"
            data-kind={kind}
            aria-label={kind + ' exercises'}
          >
            <h2>{kind}</h2>
            <div className="exercise-list">
              {group.map(({ path, title, description, icon }) => (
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
    </>
  )
}

export default function Practice() {
  const { profile, session } = useAuth()
  const userId = session?.user.id
  const voice = useVoiceAvailable(profile?.target_language ?? 'es')
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [recent, setRecent] = useState<string[] | null>(() => readRecent(userId))
  const [unknown, setUnknown] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!userId) return
    let alive = true
    const since = new Date(Date.now() - RECENT_DAYS * 86_400_000).toISOString()
    void supabase
      .from('game_sessions')
      .select('game_type')
      .eq('user_id', userId)
      .gte('played_at', since)
      .order('played_at', { ascending: false })
      .limit(500)
      .then(({ data, error }) => {
        if (!alive) return
        // Without any history to go on, hide nothing.
        if (error) return setUnknown(true)
        const types = [...new Set(((data ?? []) as { game_type: string }[]).map((row) => row.game_type))]
        setUnknown(false)
        setRecent(types)
        try {
          localStorage.setItem(recentKey(userId), JSON.stringify(types))
        } catch {
          /* The list is reloaded next time. */
        }
      })
    return () => {
      alive = false
    }
  }, [userId])
  const filtering = category !== 'All' || search.trim() !== ''
  const filtered = exercises.filter(
    (exercise) =>
      (category === 'All' || exercise.kind === category) &&
      (exercise.title + ' ' + exercise.description).toLowerCase().includes(search.trim().toLowerCase()),
  )
  // Search and the category tabs always look through every exercise.
  const { shown, more } =
    filtering || (unknown && recent === null)
      ? { shown: filtered, more: [] }
      : splitExercises(filtered, recent ?? [])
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
          {['All', ...exerciseKinds].map((c) => (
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
        {shown.length} {shown.length === 1 ? 'exercise' : 'exercises'}
        {more.length > 0 && ` · ${more.length} more below`}
      </p>
      <ExerciseGroups rows={shown} voice={voice} />
      {more.length > 0 && (
        <section className="more-exercises" aria-label="More exercises">
          <button
            type="button"
            className="button secondary"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? 'Hide other exercises' : `More exercises (${more.length})`}
          </button>
          {open && (
            <>
              <p className="exercise-count">
                You have not finished a round of these in the last {RECENT_DAYS} days. Play one and it moves back up.
              </p>
              <ExerciseGroups rows={more} voice={voice} />
            </>
          )}
        </section>
      )}
      {!filtered.length && (
        <p className="empty-copy">
          No exercises match. Try another word or category.
        </p>
      )}
    </div>
  )
}
