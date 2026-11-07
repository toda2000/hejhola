import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLearningProgress } from '../lib/learning'
import { chooseStory, readStoryChoice, startStoryJourney, storyLevel } from '../lib/story-rotation'
import type { StoryLevel } from '../lib/story-rotation'
import type { Language } from '../lib/types'
import { stories } from '../content/stories'
import { storyConversation } from '../content/story-conversations'
import { Icon } from './UI'
import './story-journey.css'

export default function StoryJourney({ user, language }: { user: string; language: Language }) {
  const { rows, loaded, error } = useLearningProgress(user)
  const [choice] = useState(() => readStoryChoice(user, language))
  const [level, setLevel] = useState<StoryLevel>(() => {
    try {
      const saved = localStorage.getItem(`hejhola-story-level:${user}:${language}`)
      if (saved === 'Easy' || saved === 'A little harder') return saved
    } catch { /* Default remains available. */ }
    return choice ? storyLevel(choice.id) : 'Easy'
  })
  const now = new Date()
  const day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
  const selected = chooseStory(rows, language, day, level, choice)
  const story = stories.find(s => s.id === selected.id)!
  const scene = storyConversation(story.id)!
  const read = rows.some(r => r.kind === 'story' && r.content_id === story.id && r.language === language && r.completed_at)
  const join = selected.continuing && read
  const url = (join ? '/practice/speaking/story-' : '/practice/stories/') + story.id + '?language=' + language
  return <section className="story-journey" aria-labelledby="journey-heading">
    <div className="journey-heading">
      <h2 id="journey-heading">Step into a story.</h2>
      <label className="journey-level">Reading level
        <select value={level} onChange={e => {
          const next = e.target.value as StoryLevel
          setLevel(next)
          try { localStorage.setItem(`hejhola-story-level:${user}:${language}`, next) } catch { /* Optional preference. */ }
        }}><option>Easy</option><option>A little harder</option></select>
      </label>
    </div>
    <div className="journey-scene">
      <img className="journey-art" src={`/story-art/${story.id}/sentence-${story.illustrations.at(-1)!.afterSentence}.webp`}
        alt={story.illustrations.at(-1)!.alt} width="720" height="480" fetchPriority="high" />
      <div className="journey-invitation">
        <h3 lang={language}>{story.title[language]}</h3>
        <p>{scene.invitation}</p>
        <p className="journey-format">{language === 'sv' ? 'Swedish' : 'Chilean Spanish'} · About 5 minutes</p>
        {!loaded && !error ? <p role="status">Finding your place…</p> : <Link className="button primary" to={url}
          onClick={() => startStoryJourney(user, language, story.id, !selected.continuing)}>
          {join ? 'Continue · Talk to ' + scene.partner : selected.continuing ? 'Continue reading' : 'Start this story'} <Icon name="arrow" size={18} />
        </Link>}
        <Link className="journey-other" to={'/practice/stories?language=' + language}>Choose another story</Link>
      </div>
    </div>
    <ol className="journey-steps" aria-label="Your five-minute experience">
      <li><strong>Read</strong><span>A short story. Free translations.</span></li>
      <li><strong>Join in</strong><span>Talk with a character for 3 minutes.</span></li>
      <li><strong>Keep a phrase</strong><span>Something from your conversation.</span></li>
    </ol>
    {error && <p role="status">Your history couldn’t sync. You can still read; reconnect to restore your saved place.</p>}
  </section>
}
