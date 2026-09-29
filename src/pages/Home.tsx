import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { buildQueue } from '../lib/queue'
import { fetchUserStats } from '../lib/stats'
import type { UserStats } from '../lib/stats'
import { errorMessage } from '../lib/data'
import { ErrorNotice, Icon, Loading, WordPostcard } from '../components/UI'
import type { Pack, Word } from '../lib/types'
export default function Home() {
  const { session, profile } = useAuth()
  const userId = session?.user.id
  const dailyGoal = profile?.daily_goal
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
      const [queue, stats, packRes] = await Promise.all([
        buildQueue(userId),
        fetchUserStats(userId, dailyGoal),
        supabase
          .from('packs')
          .select('*, words(count)')
          .order('level')
          .order('name'),
      ])
      if (packRes.error) throw packRes.error
      setData({
        due: queue.dueCount,
        fresh: queue.newCount,
        stats,
        packs: (packRes.data ?? [])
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
  const language = profile?.target_language === 'sv' ? 'Swedish' : 'Spanish'
  const ready = !!data && data.due + data.fresh > 0
  const pct = data
    ? Math.min(100, (data.stats.todayXp / data.stats.dailyGoal) * 100)
    : 0
  return (
    <div className="study-desk">
      <div className="desk-date">
        <span className="eyebrow">YOUR EVERYDAY LANGUAGE STUDIO</span>
        <span>
          {new Date().toLocaleDateString('en-GB', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </span>
      </div>
      <section className="desk-hero">
        <div className="hero-copy">
          <span className="hero-greeting">
            {profile?.target_language === 'sv' ? 'Hej' : 'Hola'},{' '}
            {profile?.display_name}.
          </span>
          <h1>
            A few words.
            <br />A world <em>closer.</em>
          </h1>
          <p>
            {loading
              ? 'Getting your next little step ready.'
              : error
                ? 'Your practice will be here when the connection is back.'
                : ready
                  ? `${data!.due} words to revisit. ${data!.fresh} new ones to discover. Make a little room for ${language} today.`
                  : `Your reviews are done for now. Keep your ${language} moving with a little extra practice.`}
          </p>
          <Link
            className="button primary hero-button"
            to={ready ? '/flashcards' : '/games/type'}
          >
            {ready ? 'Start today’s practice' : 'Extra practice'}
            <Icon name="arrow" />
          </Link>
          <span className="hero-footnote">
            {ready
              ? 'About 5 minutes · at your own pace'
              : 'Choose your pace. Every little bit counts.'}
          </span>
        </div>
        <WordPostcard sv={data?.word?.sv} es={data?.word?.es} />
      </section>
      {error && <ErrorNotice message={error} retry={() => void load()} />}
      <section className="daily-strip">
        <div className="daily-label">
          <span className="small-sun">✳</span>
          <div>
            <strong>Your daily goal</strong>
            <span>
              {loading
                ? 'Checking your progress…'
                : data
                  ? `${data.stats.todayXp} of ${data.stats.dailyGoal} XP today`
                  : 'Progress is unavailable'}
            </span>
          </div>
        </div>
        <div className="daily-meter">
          <div style={{ width: `${pct}%` }} />
        </div>
        <Link to="/progress" className="daily-streak">
          <span>{data?.stats.streak ?? '—'}</span>
          <div>
            day streak
            <Icon name="arrow" size={16} />
          </div>
        </Link>
      </section>
      <div className="desk-section-heading">
        <div>
          <span className="eyebrow">ONE STEP AT A TIME</span>
          <h2>Your practice, three ways.</h2>
        </div>
        <Link to="/practice">
          Explore all exercises
          <Icon name="arrow" size={18} />
        </Link>
      </div>
      <div className="pathway-grid">
        {[
          {
            to: '/flashcards',
            number: '01',
            title: 'Make it stick.',
            tag: 'REMEMBER',
            text: 'Revisit familiar words and meet a few new ones.',
            color: 'peach',
            icon: 'practice',
          },
          {
            to: '/games/type',
            number: '02',
            title: 'Find your words.',
            tag: 'RECALL',
            text: 'Write a translation. Give your memory a little space.',
            color: 'sage',
            icon: 'words',
          },
          {
            to: '/games/boss',
            number: '03',
            title: 'Start talking.',
            tag: 'IN CONTEXT',
            text: 'Try a real-life exchange, one reply at a time.',
            color: 'blue',
            icon: 'together',
          },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`pathway-card ${item.color}`}
          >
            <div>
              <span className="pathway-number">{item.number}</span>
              <Icon name={item.icon} size={26} />
            </div>
            <span className="eyebrow">{item.tag}</span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <span className="pathway-action">
              Let’s practice
              <Icon name="arrow" size={18} />
            </span>
          </Link>
        ))}
      </div>
      <div className="desk-bottom">
        <section className="collection-section">
          <div className="desk-section-heading">
            <div>
              <span className="eyebrow">WORDS FOR YOUR WORLD</span>
              <h2>In your collection.</h2>
            </div>
            <Link to="/packs">
              See all
              <Icon name="arrow" size={16} />
            </Link>
          </div>
          {loading ? (
            <Loading text="Opening your collection…" />
          ) : data?.packs.length ? (
            data.packs.map((pack, index) => (
              <Link
                key={pack.id}
                to={`/packs/${pack.id}`}
                className="collection-row"
              >
                <span className={`collection-initial tone-${index}`}>
                  {['Aa', 'Ññ', 'Åå'][index]}
                </span>
                <div>
                  <strong>{pack.name}</strong>
                  <span>
                    {pack.words[0]?.count ?? 0} words · Level {pack.level}
                  </span>
                </div>
                <Icon name="arrow" size={20} />
              </Link>
            ))
          ) : (
            <Link className="empty-collection" to="/packs">
              Choose a word pack to fill your collection.
              <Icon name="arrow" />
            </Link>
          )}
        </section>
        <section className="together-card">
          <span className="eyebrow">BETTER, TOGETHER</span>
          <div className="paired-letters">
            <span>å</span>
            <span>ñ</span>
          </div>
          <h2>
            Two languages.
            <br />
            A shared habit.
          </h2>
          <p>
            A shared word collection and a friendly daily duel. Learning is
            better with company.
          </p>
          <Link to="/duel">
            Meet in the daily duel
            <Icon name="arrow" size={18} />
          </Link>
        </section>
      </div>
      <footer className="desk-footer">
        <span>HejHola — made for the way you learn.</span>
        <span>Svenska ↔ Español</span>
      </footer>
    </div>
  )
}
