import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { outbox } from '../lib/writes'
import { Link } from 'react-router-dom'
import LearningActivity from '../components/LearningActivity'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { buildQueue } from '../lib/queue'
import { fetchUserStats } from '../lib/stats'
import type { UserStats } from '../lib/stats'
import { errorMessage } from '../lib/data'
import { speak, useVoiceAvailable } from '../lib/tts'
import { ErrorNotice, Icon, Loading } from '../components/UI'
import StoryJourney from '../components/StoryJourney'
import type { Pack, Word } from '../lib/types'

export default function Home() {
  const { session, profile } = useAuth()
  const userId = session?.user.id
  const dailyGoal = profile?.daily_goal
  const practiceRevision = useSyncExternalStore(outbox.subscribe, outbox.snapshot)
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
  const latestLoad = useRef(0)
  const load = useCallback(async () => {
    if (!userId || !dailyGoal) return
    const request = ++latestLoad.current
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
      if (request !== latestLoad.current) return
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
      if (request === latestLoad.current) setError(errorMessage(e))
    } finally {
      if (request === latestLoad.current) setLoading(false)
    }
  }, [userId, dailyGoal])
  useEffect(() => {
    void load()
  }, [load, practiceRevision])
  const ready = !!data && data.due + data.fresh > 0
  const pct = data
    ? Math.min(100, (data.stats.todayXp / data.stats.dailyGoal) * 100)
    : 0
  const language = target === 'sv' ? 'Swedish' : 'Spanish'
  const word = data?.word

  return (
    <div className="dashboard">
      <div className="trail-greeting">
        <div>
          <h1>
            {target === 'sv' ? 'Hej' : 'Hola'}, {profile?.display_name}.
          </h1>
        </div>
        <div className="learner-stats">
          <Link
            to="/progress"
            className="stat-pill streak-stat"
            aria-label={(data?.stats.streak ?? 0) + ' day streak'}
          >
            <Icon name="flame" size={23} />
            <strong>{data?.stats.streak ?? '—'}</strong>
            <span>day streak</span>
          </Link>
          <Link to="/progress" className="stat-pill xp-stat">
            <Icon name="bolt" size={23} />
            <strong>{data?.stats.totalXp.toLocaleString() ?? '—'}</strong>
            <span>XP</span>
          </Link>
        </div>
      </div>
      {error && <ErrorNotice message={error} retry={() => void load()} />}
      {userId && <StoryJourney key={userId + target} user={userId} language={target} />}
      <nav className="journey-shortcuts" aria-label="More ways to practise">
        <Link to="/practice/speaking/free"><Icon name="chat" size={19} />Just talk</Link>
        <Link to="/flashcards"><Icon name="words" size={19} />Review words</Link>
        <Link to="/practice/interpreter"><Icon name="together" size={19} />Live Interpreter</Link>
        <Link to="/practice">All practice <Icon name="arrow" size={16} /></Link>
      </nav>
      <div className="trail-layout">
        <div className="trail-main">
          <section className="journey-review" aria-labelledby="review-heading">
            <div><h2 id="review-heading">Keep your words close.</h2>
              <p>{loading ? 'Getting your words ready…' : `${data?.due ?? 0} due for review · ${data?.fresh ?? 0} new words`}</p></div>
            <Link className="button secondary" to={ready ? '/flashcards' : '/packs'}>{ready ? 'Start review' : 'Choose a collection'}</Link>
          </section>
          <LearningActivity />
          <section className="collection-section">
            <div className="section-heading">
              <h2>Your word collections</h2>
              <Link to="/packs">
                See all <Icon name="arrow" size={16} />
              </Link>
            </div>
            {loading ? (
              <Loading text="Loading collections." />
            ) : data?.packs.length ? (
              <div className="home-collections">
                {data.packs.map((pack, index) => (
                  <Link
                    key={pack.id}
                    to={'/packs/' + pack.id}
                    className="home-collection"
                  >
                    <span
                      className={'collection-icon collection-color-' + index}
                    >
                      <Icon name="words" size={24} />
                    </span>
                    <span>
                      <strong>{pack.name}</strong>
                      <small>
                        {pack.words[0]?.count ?? 0} words · Level {pack.level}
                      </small>
                    </span>
                    <Icon name="chevron" size={18} />
                  </Link>
                ))}
              </div>
            ) : (
              <Link className="empty-collection" to="/packs">
                Choose an active collection <Icon name="arrow" size={18} />
              </Link>
            )}
          </section>
        </div>
        <aside className="trail-sidebar">
          <section className="daily-quest" aria-labelledby="quest-heading">
            <div className="panel-heading">
              <h2 id="quest-heading">Your daily goal</h2>
              <Link to="/settings" aria-label="Change daily goal">
                <Icon name="settings" size={19} />
              </Link>
            </div>
            <div className="quest-icon">
              <Icon name={pct >= 100 ? 'check' : 'target'} size={35} />
            </div>
            <h3>{pct >= 100 ? 'Goal smashed!' : 'Make a little progress'}</h3>
            <p>
              {pct >= 100
                ? 'You reached your daily practice goal.'
                : 'Complete a round to earn practice XP.'}
            </p>
            <div className="quest-count">
              <strong>{data?.stats.todayXp ?? '—'} XP</strong>
              <span>/ {data?.stats.dailyGoal ?? dailyGoal} XP</span>
            </div>
            <div
              className="quest-meter"
              role="progressbar"
              aria-label="Daily XP goal"
              aria-valuenow={data?.stats.todayXp ?? 0}
              aria-valuemin={0}
              aria-valuemax={Math.max(
                data?.stats.dailyGoal ?? dailyGoal ?? 1,
                data?.stats.todayXp ?? 0,
              )}
            >
              <span style={{ width: pct + '%' }} />
            </div>
            <Link to="/progress" className="quest-link">
              View your progress <Icon name="arrow" size={16} />
            </Link>
          </section>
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
                    Collection <Icon name="arrow" size={16} />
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
                  ? 'Loading a word.'
                  : 'Activate a collection to see a word here.'}
              </p>
            )}
          </section>
          <Link className="duel-link" to="/duel">
            <span className="duel-icon">
              <Icon name="together" size={29} />
            </span>
            <span>
              <strong>Better together</strong>
              <small>Try today's 20-word duel.</small>
            </span>
            <Icon name="chevron" size={18} />
          </Link>
          <p className="trail-level">
            Practice level {data?.stats.level ?? '—'}{' '}
            <span>XP celebrates practice, not proficiency.</span>
          </p>
        </aside>
      </div>
    </div>
  )
}
