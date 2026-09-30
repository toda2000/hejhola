import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { buildQueue } from '../lib/queue'
import { fetchUserStats } from '../lib/stats'
import type { UserStats } from '../lib/stats'
import { errorMessage } from '../lib/data'
import { speak, useVoiceAvailable } from '../lib/tts'
import { ErrorNotice, Icon, Loading } from '../components/UI'
import type { Pack, Word } from '../lib/types'

const shortcuts = [
  {
    to: '/games/type',
    title: 'Write a translation',
    text: 'Recall a word without hints',
    icon: 'write',
  },
  {
    to: '/games/hear',
    title: 'Listen & choose',
    text: 'Match a spoken word to its meaning',
    icon: 'audio',
  },
  {
    to: '/games/builder',
    title: 'Build a sentence',
    text: 'Practise word order in everyday phrases',
    icon: 'chat',
  },
]
export default function Home() {
  const { session, profile } = useAuth()
  const userId = session?.user.id
  const dailyGoal = profile?.daily_goal
  const target = profile?.target_language ?? 'es'
  const voice = useVoiceAvailable(target)
  const [data, setData] = useState<{
    due: number
    fresh: number
    stats: UserStats
    packs: (Pack & { words: { count: number }[] })[]
    word?: Word
  } | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    if (!userId || !dailyGoal) return
    setLoading(true)
    setError('')
    try {
      const [queue, stats, packs] = await Promise.all([
        buildQueue(userId),
        fetchUserStats(userId, dailyGoal),
        supabase
          .from('packs')
          .select('*, words(count)')
          .order('level')
          .order('name'),
      ])
      if (packs.error) throw packs.error
      setData({
        due: queue.dueCount,
        fresh: queue.newCount,
        stats,
        packs: (packs.data ?? [])
          .filter((p) => queue.pool.some((w) => w.pack_id === p.id))
          .slice(0, 3),
        word: queue.pool.find((w) => !w.sv.includes(' ') && w.sv.length < 15),
      })
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [userId, dailyGoal])
  useEffect(() => {
    void load()
  }, [load])
  const ready = !!data && data.due + data.fresh > 0
  const pct = data
    ? Math.min(100, (data.stats.todayXp / data.stats.dailyGoal) * 100)
    : 0
  const language = target === 'sv' ? 'Swedish' : 'Spanish'
  const word = data?.word
  return (
    <div className="dashboard">
      <div className="page-heading">
        <div>
          <p className="page-kicker">YOUR DAILY PRACTICE</p>
          <h1>
            {target === 'sv' ? 'Hej' : 'Hola'}, {profile?.display_name}.
          </h1>
        </div>
        <time dateTime={new Date().toISOString().slice(0, 10)}>
          {new Date().toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
          })}
        </time>
      </div>
      {error && <ErrorNotice message={error} retry={() => void load()} />}
      <div className="today-grid">
        <section className="review-panel" aria-labelledby="review-heading">
          <div className="review-panel-top">
            <span className="lesson-label">
              <Icon name="layers" size={18} /> SPACED REPETITION
            </span>
            <span className="session-tag">{language}</span>
          </div>
          <h2 id="review-heading">
            {loading
              ? 'Loading your review…'
              : error
                ? 'Practice is unavailable'
                : ready
                  ? "Today's review"
                  : 'Reviews complete'}
          </h2>
          <p>
            {ready
              ? 'Review the words that are due, then learn a few new ones.'
              : error
                ? 'Check your connection and retry above.'
                : loading
                  ? 'Checking your words and review schedule.'
                  : 'Your scheduled words are done. Choose an exercise for extra practice.'}
          </p>
          <div className="review-counts">
            <div>
              <strong>{loading || error ? '—' : (data?.due ?? 0)}</strong>
              <span>words to review</span>
            </div>
            <div>
              <strong>{loading || error ? '—' : (data?.fresh ?? 0)}</strong>
              <span>new words</span>
            </div>
          </div>
          <div className="review-panel-bottom">
            {loading || error ? (
              <button className="button light" disabled>
                {loading ? 'Getting ready…' : 'Retry to start'}
              </button>
            ) : (
              <Link
                className="button light"
                to={ready ? '/flashcards' : '/games/type'}
              >
                {ready ? 'Start review' : 'Extra practice'}
                <Icon name="arrow" size={18} />
              </Link>
            )}
            <span>
              <Icon name="clock" size={15} />
              {ready ? 'About 5 minutes' : 'At your own pace'}
            </span>
          </div>
        </section>
        <section className="goal-panel" aria-labelledby="goal-heading">
          <div className="panel-heading">
            <h2 id="goal-heading">Daily goal</h2>
            <Link to="/settings" aria-label="Change daily goal">
              <Icon name="settings" size={18} />
            </Link>
          </div>
          <div
            className="goal-ring"
            role="img"
            aria-label={
              data
                ? data.stats.todayXp +
                  ' of ' +
                  data.stats.dailyGoal +
                  ' XP today'
                : 'Daily progress unavailable'
            }
          >
            <svg viewBox="0 0 132 132" aria-hidden="true">
              <circle className="ring-track" cx="66" cy="66" r="55" />
              <circle
                className="ring-value"
                cx="66"
                cy="66"
                r="55"
                pathLength="100"
                strokeDasharray={pct + ' 100'}
                style={{ opacity: pct > 0 ? 1 : 0 }}
              />
            </svg>
            <div>
              <strong>
                {data ? data.stats.todayXp : '—'}
                <small>XP</small>
              </strong>
              <span>of {data?.stats.dailyGoal ?? dailyGoal} XP</span>
            </div>
          </div>
          <p className="goal-caption">
            {pct >= 100 ? 'Daily goal reached' : 'Complete a round to earn XP'}
          </p>
          <Link to="/progress" className="streak-row">
            <span className="streak-icon">
              <Icon name="flame" size={22} />
            </span>
            <span>
              <strong>{data?.stats.streak ?? '—'} day streak</strong>
              <small>Days reaching your goal</small>
            </span>
            <Icon name="chevron" size={18} />
          </Link>
        </section>
      </div>
      <div className="dashboard-columns">
        <div className="dashboard-left">
          <section className="skill-section">
            <div className="section-heading">
              <h2>Practise a skill</h2>
              <Link to="/practice">
                All exercises
                <Icon name="arrow" size={16} />
              </Link>
            </div>
            <div className="skill-list">
              {shortcuts.map((item) => (
                <Link key={item.to} to={item.to} className="skill-row">
                  <span className="skill-icon">
                    <Icon name={item.icon} size={22} />
                  </span>
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.text}</small>
                  </span>
                  <Icon name="chevron" size={18} />
                </Link>
              ))}
            </div>
          </section>
          <section className="collection-section">
            <div className="section-heading">
              <h2>Active collections</h2>
              <Link to="/packs">
                Manage
                <Icon name="arrow" size={16} />
              </Link>
            </div>
            {loading ? (
              <Loading text="Loading collections…" />
            ) : data?.packs.length ? (
              <div className="home-collections">
                {data.packs.map((pack) => (
                  <Link
                    key={pack.id}
                    to={'/packs/' + pack.id}
                    className="home-collection"
                  >
                    <span className="collection-icon">
                      <Icon name="words" size={21} />
                    </span>
                    <span>
                      <strong>{pack.name}</strong>
                      <small>
                        {pack.words[0]?.count ?? 0} words · Level {pack.level}
                      </small>
                    </span>
                    <Icon name="chevron" size={17} />
                  </Link>
                ))}
              </div>
            ) : (
              <Link className="empty-collection" to="/packs">
                Choose an active collection
                <Icon name="arrow" size={18} />
              </Link>
            )}
          </section>
        </div>
        <aside className="dashboard-right">
          <section className="word-preview">
            <div className="panel-heading">
              <h2>A word to practise</h2>
              <span className={'flag flag-' + target} aria-hidden="true" />
            </div>
            {word ? (
              <>
                <p className="word-language">{language}</p>
                <h3 lang={target}>{word[target]}</h3>
                <p
                  className="word-translation"
                  lang={target === 'es' ? 'sv' : 'es'}
                >
                  {word[target === 'es' ? 'sv' : 'es']}
                </p>
                {(target === 'es' ? word.es_example : word.sv_example) && (
                  <p className="word-example" lang={target}>
                    {target === 'es' ? word.es_example : word.sv_example}
                  </p>
                )}
                <div className="word-preview-actions">
                  <button
                    className="text-link"
                    disabled={voice === false}
                    onClick={() => speak(word[target], target, 0.9, true)}
                  >
                    <Icon name="audio" size={18} />
                    Listen
                  </button>
                  <Link className="text-link" to={'/packs/' + word.pack_id}>
                    View collection
                    <Icon name="arrow" size={16} />
                  </Link>
                </div>
                {voice === false && (
                  <small className="voice-notice">
                    A {language} voice is needed for listening.
                  </small>
                )}
              </>
            ) : (
              <p className="empty-copy">
                {loading
                  ? 'Loading a word…'
                  : 'Activate a collection to see a word here.'}
              </p>
            )}
          </section>
          <Link className="duel-link" to="/duel">
            <span className="duel-icon">
              <Icon name="together" size={24} />
            </span>
            <span>
              <strong>Daily duel</strong>
              <small>20 words. The same challenge for both learners.</small>
            </span>
            <Icon name="chevron" size={18} />
          </Link>
          <div className="xp-summary">
            <span>Total practice XP</span>
            <strong>{data?.stats.totalXp.toLocaleString() ?? '—'}</strong>
            <span>Level {data?.stats.level ?? '—'}</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
