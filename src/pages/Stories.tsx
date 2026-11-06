import { Fragment, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { stories } from '../content/stories'
import type { Story } from '../content/stories'
import type { Gloss } from '../content/after-work'
import type { Language } from '../lib/types'
import type { Phrase } from '../lib/bakery-phrase'
import { savePracticePhrase } from '../lib/save-speaking-phrase'
import './stories.css'

function sentence(parts: Gloss[]) {
  return parts.map(([text]) => text).join(' ')
}

function SaveLookup({ userId, pair }: { userId: string; pair: Phrase }) {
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
    {pack ? <Link to={'/packs/' + pack}>Saved · View in Words</Link> :
      <button disabled={saving} onClick={save}>{saving ? 'Saving…' : failed ? 'Retry save' : 'Save for practice'}</button>}
    {failed && <span>Couldn’t save. Check your connection and try again.</span>}
  </div>
}

function Reader({ story, language, userId }: { story: Story; language: Language; userId: string }) {
  const other = language === 'es' ? 'sv' : 'es'
  const [lookup, setLookup] = useState<{ line: number; part: number | null } | null>(null)
  function toggle(line: number, part: number | null) {
    setLookup(current => current?.line === line && current.part === part ? null : { line, part })
  }
  return <article aria-labelledby="story-title">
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
      const pair = language === 'es' ? { es: original, sv: translation } : { sv: original, es: translation }
      return <section className="story-line" key={index} aria-label={'Sentence ' + (index + 1)}>
        <div className="story-text" lang={language}>{parts.map(([text], i) =>
          <Fragment key={i}>{i > 0 && ' '}<button type="button" aria-expanded={active?.part === i}
            className="story-term" onClick={() => toggle(index, i)}>{text}</button></Fragment>)}</div>
        <button type="button" className="story-translate" aria-expanded={active?.part === null}
          onClick={() => toggle(index, null)}>{active?.part === null ? 'Hide translation' : 'Translate sentence'}</button>
        {active && <div className="story-lookup">
          <p aria-live="polite">{term && <><strong lang={language}>{original}</strong>{' · '}</>}<span lang={other}>{translation}</span></p>
          <SaveLookup key={JSON.stringify(pair)} userId={userId} pair={pair} />
        </div>}
        {illustration && <img className="story-scene" alt={illustration.alt}
          src={'/story-art/' + story.id + '/sentence-' + illustration.afterSentence + '.webp'}
          width="720" height="480" loading="lazy" decoding="async" />}
      </section>
    })}</div>
    <Link className="story-exit" to="/practice/stories">Choose another story</Link>
  </article>
}

export default function Stories() {
  const { profile, session } = useAuth()
  const { storyId } = useParams()
  const story = stories.find(item => item.id === storyId)
  const [language, setLanguage] = useState<Language>(profile?.target_language ?? 'es')
  if (!session) return null
  if (storyId && !story) return <Navigate to="/practice/stories" replace />
  return <div className="story-reader">
    <div className="story-toolbar">{story ? <Link to="/practice/stories">‹ All stories</Link> : <Link to="/practice">‹ Practice</Link>}
      <label>Read in <select value={language} onChange={e => setLanguage(e.target.value as Language)}>
        <option value="sv">Swedish</option><option value="es">Spanish</option>
      </select></label>
    </div>
    {story ? <Reader key={story.id + language} story={story} language={language} userId={session.user.id} /> :
      <section className="story-library">
        <h1>Stories</h1>
        <p className="story-hint">Choose a story. Tap any word or sentence as you read for a free translation.</p>
        {(['Easy', 'A little harder'] as const).map(level => <section key={level}>
          <h2>{level}</h2>
          <ul>{stories.filter(item => item.level === level).map(item => <li key={item.id}>
            <Link to={'/practice/stories/' + item.id}>
              <img className="story-cover" src={'/story-art/' + item.id + '/cover.webp'} width="360" height="480" alt="" />
              <span lang={language}>{item.title[language]}</span>
              <small>{item.lines.length} sentences</small>
            </Link>
          </li>)}</ul>
        </section>)}
      </section>}
  </div>
}
