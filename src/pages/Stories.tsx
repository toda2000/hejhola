import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { recordLearning, useLearningProgress } from '../lib/learning'
import type { LearningProgress } from '../lib/learning'
import SyncStatus from '../components/SyncStatus'
import { useAuth } from '../auth/AuthProvider'
import { stories } from '../content/stories'
import { storyConversation } from '../content/story-conversations'
import { startStoryJourney } from '../lib/story-rotation'
import type { Story } from '../content/stories'
import type { Gloss } from '../content/after-work'
import type { Language } from '../lib/types'
import type { Phrase } from '../lib/bakery-phrase'
import { savePracticePhrase } from '../lib/save-speaking-phrase'
import './stories.css'
import '../components/story-journey.css'

function sentence(parts: Gloss[]) {
  return parts.map(([text]) => text).join(' ')
}

function SaveLookup({ userId, pair }: { userId: string; pair: Phrase & { sv_example: string; es_example: string } }) {
  const [saving, setSaving] = useState(false)
  const [pack, setPack] = useState('')
  const [failed, setFailed] = useState(false)
  async function save() {
    setSaving(true)
    setFailed(false)
    try {
      setPack(await savePracticePhrase(userId, pair, 'stories'))
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }
  return <div className="story-save" aria-live="polite">
    {pack ? <><Link to={'/packs/' + pack}>Saved · View in Words</Link><Link to="/games/starred">Practise saved words</Link></> :
      <button disabled={saving} onClick={save}>{saving ? 'Saving…' : failed ? 'Retry save' : 'Save for practice'}</button>}
    {failed && <span>Couldn’t save. Check your connection and try again.</span>}
  </div>
}

function Reader({ story, language, userId, progress, loaded }: {
  story: Story; language: Language; userId: string; progress?: LearningProgress; loaded: boolean
}) {
  const other = language === 'es' ? 'sv' : 'es'
  const article = useRef<HTMLElement>(null)
  const restored = useRef(false)
  const lastPosition = useRef(0)
  const startedAt = useRef(Date.now())
  const [finished, setFinished] = useState(false)
  const completed = finished || !!progress?.completed_at
  const hasProgress = !!progress
  const conversation = storyConversation(story.id)
  useEffect(() => { startStoryJourney(userId, language, story.id) }, [userId, language, story.id])
  useEffect(() => {
    if (!loaded || restored.current) return
    restored.current = true
    lastPosition.current = progress?.position ?? 0
    if (progress && !progress.completed_at && progress.position > 0)
      article.current?.querySelectorAll('.story-text')[Math.min(progress.position, story.lines.length - 1)]?.scrollIntoView({ block: 'center' })
  }, [loaded, progress, story.lines.length])
  useEffect(() => {
    if (!loaded || completed || !article.current) return
    if (!hasProgress) recordLearning(userId, 'story', story.id, language, 0)
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const position = Number((entry.target as HTMLElement).dataset.position)
        if (entry.isIntersecting && position > lastPosition.current) {
          lastPosition.current = position
          recordLearning(userId, 'story', story.id, language, position)
        }
      }
    }, { rootMargin: '-20% 0px -50% 0px' })
    article.current.querySelectorAll('.story-text').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [loaded, completed, hasProgress, userId, story.id, language])
  const [lookup, setLookup] = useState<{ line: number; part: number | null } | null>(null)
  function toggle(line: number, part: number | null) {
    setLookup(current => current?.line === line && current.part === part ? null : { line, part })
  }
  return <article ref={article} aria-labelledby="story-title">
    <header className="story-heading">
      <img src={'/story-art/' + story.id + '/cover.webp'} alt="" width="75" height="100" />
      <h1 id="story-title" lang={language}>{story.title[language]}</h1>
    </header>
    <p className="story-hint">Tap a word for its meaning, or translate a whole sentence. All lookups are free.</p>
    <div className="story-lines">{story.lines.map((line, index) => {
      const parts = line[language]
      const illustration = story.illustrations.find(scene => scene.afterSentence === index + 1)
      const active = lookup?.line === index ? lookup : null
      const term = active && active.part !== null ? parts[active.part] : null
      const original = term ? term[0].replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '') : sentence(parts)
      const translation = term ? term[1] : sentence(line[other])
      const grammarNote = !!term && /bestämd artikel/i.test(translation)
      const examples = { sv_example: sentence(line.sv), es_example: sentence(line.es) }
      const pair = { ...(grammarNote ? { sv: examples.sv_example, es: examples.es_example } :
        language === 'es' ? { es: original, sv: translation } : { sv: original, es: translation }), ...examples }
      return <section className="story-line" key={index} aria-label={'Sentence ' + (index + 1)}>
        <div className="story-text" data-position={index} lang={language}>{parts.map(([text], i) =>
          <Fragment key={i}>{i > 0 && ' '}<button type="button" aria-expanded={active?.part === i}
            className="story-term" onClick={() => toggle(index, i)}>{text}</button></Fragment>)}</div>
        <button type="button" className="story-translate" aria-expanded={active?.part === null}
          onClick={() => toggle(index, null)}>{active?.part === null ? 'Hide translation' : 'Translate sentence'}</button>
        {active && <div className="story-lookup">
          <p aria-live="polite">{term && <><strong lang={language}>{original}</strong>{' · '}</>}<span lang={other}>{translation}</span></p>
          {grammarNote && <small>This is a grammar note. Save the sentence to practise it in context.</small>}
          <SaveLookup key={JSON.stringify(pair)} userId={userId} pair={pair} />
        </div>}
        {illustration && <img className="story-scene" alt={illustration.alt}
          src={'/story-art/' + story.id + '/sentence-' + illustration.afterSentence + '.webp'}
          width="720" height="480" loading="lazy" decoding="async" />}
      </section>
    })}</div>
    <div className="story-finish">
      {completed ? <p role="status">Story completed · practise what you saved.</p> :
        <button className="button primary" disabled={!loaded} onClick={() => {
          setFinished(true)
          recordLearning(userId, 'story', story.id, language, story.lines.length, true, (Date.now() - startedAt.current) / 1000)
        }}>Finish story · 15 XP</button>}
      <SyncStatus />
      <Link to="/games/starred">Practise saved words</Link>
    </div>
    {completed && conversation && <section className="story-handoff" aria-label="Continue the story out loud">
      <img src={`/story-art/${story.id}/sentence-${story.illustrations.at(-1)!.afterSentence}.webp`}
        alt={story.illustrations.at(-1)!.alt} width="720" height="480" loading="lazy" />
      <div><h2>The story doesn’t end here.</h2>
        <p>Join {conversation.partner} for a short conversation in {language === 'sv' ? 'Swedish' : 'Spanish'}. You can ask for help and take your time.</p>
        <Link className="button primary" to={`/practice/speaking/story-${story.id}?language=${language}`}>Talk to {conversation.partner}</Link>
        <p>3 minutes · AI character · Voice starts only when you choose. Uses API credits.</p>
      </div>
    </section>}
    <Link className="story-exit" to={'/practice/stories?language=' + language}>Choose another story</Link>
  </article>
}

export default function Stories() {
  const { profile, session } = useAuth()
  return session ? <StoryLibrary key={session.user.id} user={session.user.id} initialLanguage={profile?.target_language ?? 'es'} /> : null
}

function StoryLibrary({ user, initialLanguage }: { user: string; initialLanguage: Language }) {
  const [search, setSearch] = useSearchParams()
  const selected = search.get('language')
  const language = selected === 'sv' || selected === 'es' ? selected : initialLanguage
  const { rows, loaded, error } = useLearningProgress(user)
  const { storyId } = useParams()
  const story = stories.find(item => item.id === storyId)
  if (storyId && !story) return <Navigate to="/practice/stories" replace />
  return <div className="story-reader">
    <div className="story-toolbar">{story ? <Link to={'/practice/stories?language=' + language}>‹ All stories</Link> : <Link to="/practice">‹ Practice</Link>}
      <label>Read in <select value={language} onChange={e => setSearch({ language: e.target.value }, { replace: true })}>
        <option value="sv">Swedish</option><option value="es">Spanish</option>
      </select></label>
    </div>
    {error && <p role="status">Reading history could not sync. Reconnect and reload to save your place.</p>}
    {story ? <Reader key={story.id + language} story={story} language={language} userId={user} loaded={loaded}
      progress={rows.find(r => r.kind === 'story' && r.content_id === story.id && r.language === language)} /> :
      <section className="story-library">
        <h1>Stories</h1>
        <p className="story-hint">Choose a story. Tap any word or sentence as you read for a free translation.</p>
        {(['Easy', 'A little harder'] as const).map(level => <section key={level}>
          <h2>{level}</h2>
          <ul>{stories.filter(item => item.level === level).map(item => <li key={item.id}>
            <Link to={'/practice/stories/' + item.id + '?language=' + language}
              onClick={() => startStoryJourney(user, language, item.id, true)}>
              <img className="story-cover" src={'/story-art/' + item.id + '/cover.webp'} width="360" height="480" alt="" />
              <span lang={language}>{item.title[language]}</span>
              <small>{rows.find(r => r.kind === 'story' && r.content_id === item.id && r.language === language)?.completed_at ? 'Completed' :
                rows.some(r => r.kind === 'story' && r.content_id === item.id && r.language === language) ? 'Continue reading' : item.lines.length + ' sentences'}</small>
            </Link>
          </li>)}</ul>
        </section>)}
      </section>}
  </div>
}
