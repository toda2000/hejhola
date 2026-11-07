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
import { Mascot, useMascotKind } from '../components/Mascot'
import type { Pack, Word } from '../lib/types'

const shortcuts = [
  {
    to: '/games/type',
    title: 'Find the words',
    text: 'Recall a word without hints',
    icon: 'write',
  },
  {
    to: '/games/hear',
    title: 'Tune your ear',
    text: 'Match a spoken word to its meaning',
    icon: 'audio',
  },
  {
    to: '/games/builder',
    title: 'Put it together',
    text: 'Practise word order in everyday phrases',
    icon: 'chat',
  },
]
export default function Home() {
  const mascot = useMascotKind()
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
          <p className="page-kicker">A LITTLE PRACTICE, EVERY DAY</p>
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
      <LearningActivity />
      {target === 'es' && (
        <Link className="exercise-row bakery-entry" to="/practice/speaking">
          <span className="exercise-icon"><Icon name="chat" /></span>
          <span><strong>Practice speaking</strong><small>Bakery, café or market · 3 minutes</small></span>
          <Icon name="chevron" size={18} />
        </Link>
      )}
      <Link className="exercise-row bakery-entry" to="/practice/interpreter">
        <span className="exercise-icon"><Icon name="chat" /></span>
        <span><strong>Live Interpreter</strong><small>Share a phone for two-way captions</small></span>
        <Icon name="chevron" size={18} />
      </Link>
      <Link className="exercise-row bakery-entry" to="/practice/stories">
        <span className="exercise-icon"><Icon name="words" /></span>
        <span><strong>Stories</strong><small>Choose a short read with free translations</small></span>
        <Icon name="chevron" size={18} />
      </Link>
      <div className="trail-layout">
        <div className="trail-main">
          <section className="daily-trail" aria-labelledby="trail-heading">
            <div className="trail-banner">
              <div>
                <span className="trail-eyebrow">
                  TODAY'S TRAIL · {language.toUpperCase()}
                </span>
                <h2 id="trail-heading">Small steps. Stronger words.</h2>
                <p>
                  {loading
                    ? 'Getting your words ready…'
                    : error
                      ? 'Try again to load your review.'
                      : ready
                        ? 'Start with your review, then try a different skill.'
                        : data?.word
                          ? 'Review is clear. Keep going with a little extra practice.'
                          : 'Choose a word collection to get started.'}
                </p>
              </div>
              <span className="banner-book">
                <Icon name="words" size={32} />
              </span>
            </div>
            <div className="trail-meta">
              <span>
                <span className="tiny-dot" />
                {data?.due ?? '—'} due for review
              </span>
              <span>
                <Icon name="bolt" size={15} />
                {data?.fresh ?? '—'} new words
              </span>
              <span>
                <Icon name="clock" size={15} />
                At your own pace
              </span>
            </div>
            <div className="learning-path">
              <svg
                className="path-connector"
                viewBox="0 0 480 600"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M216 72 C216 135 306 110 306 218 S156 292 156 363 S216 427 216 510" />
              </svg>
              <div className="path-coach">
                <Mascot kind={mascot} pose="idle" size={112} />
                <span>You’ve got this!</span>
              </div>
              <div className="path-step review-step">
                <span className="start-bubble">
                  {loading ? 'LOADING' : ready ? 'START HERE' : 'KEEP GOING'}
                </span>
                {loading || error ? (
                  <button
                    className="lesson-node green"
                    disabled
                    aria-label="Review unavailable"
                  >
                    <Icon name="star" size={35} />
                  </button>
                ) : (
                  <Link
                    className="lesson-node green"
                    to={
                      ready
                        ? '/flashcards'
                        : data?.word
                          ? '/games/type'
                          : '/packs'
                    }
                    aria-label={
                      ready
                        ? 'Start review'
                        : data?.word
                          ? 'Extra practice'
                          : 'Choose a collection'
                    }
                  >
                    <Icon
                      name={ready ? 'star' : data?.word ? 'check' : 'words'}
                      size={35}
                    />
                  </Link>
                )}
                <h3>
                  {ready || loading || error
                    ? 'Review & remember'
                    : data?.word
                      ? 'Extra practice'
                      : 'Choose your words'}
                </h3>
                <p>
                  {ready
                    ? 'Your words, right when you need them.'
                    : data?.word
                      ? 'Your review queue is clear.'
                      : 'Activate a collection to start.'}
                </p>
              </div>
              {shortcuts.map((item, index) => (
                <div className={'path-step step-' + index} key={item.to}>
                  <Link
                    to={item.to}
                    className={
                      'lesson-node ' + ['blue', 'purple', 'orange'][index]
                    }
                    aria-label={item.title}
                  >
                    <Icon name={item.icon} size={32} />
                  </Link>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
            <div className="trail-footer">
              <span>Mix it up. Every skill is open.</span>
              <Link to="/practice">
                Explore exercises <Icon name="arrow" size={17} />
              </Link>
            </div>
          </section>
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
