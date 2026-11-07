import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { useLearningProgress } from '../lib/learning'
import { stories } from '../content/stories'
import { findScenario } from '../content/speaking-scenarios'

export default function LearningActivity() {
  const { session } = useAuth()
  return session ? <Activity user={session.user.id} /> : null
}

function Activity({ user }: { user: string }) {
  const { rows, error } = useLearningProgress(user)
  if (error && !rows.length) return <p role="status">Reading and speaking history could not load. Reconnect to sync.</p>
  if (!rows.length) return null
  return <section className="learning-activity" aria-label="Reading and speaking">
    <h2>Reading &amp; speaking</h2>
    {rows.slice(0, 4).map(row => {
      const story = row.kind === 'story' ? stories.find(s => s.id === row.content_id) : undefined
      const scenario = row.kind === 'speaking' ? findScenario(row.content_id, row.language) : undefined
      if (!story && !scenario) return null
      return <Link key={[row.kind, row.content_id, row.language].join(':')}
        to={story ? '/practice/stories/' + story.id + '?language=' + row.language : '/practice/speaking/' + scenario!.id + '?language=' + row.language}>
        <strong>{story ? story.title[row.language] : scenario!.title}</strong>
        <span>{row.completed_at ? 'Completed' : 'Continue reading'} · {row.language === 'sv' ? 'Swedish' : 'Spanish'} · {new Date(row.updated_at).toLocaleDateString()}</span>
      </Link>
    })}
  </section>
}
