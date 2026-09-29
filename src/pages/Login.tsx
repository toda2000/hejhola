import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, configured } from '../lib/supabase'
import { Brand, Icon, WordPostcard } from '../components/UI'
export default function Login() {
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState('')
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (!configured)
        throw new Error(
          'Sign-in is not configured on this installation. You can still explore the demo.',
        )
      const result = await supabase.auth.signInWithPassword({ email, password })
      if (result.error) throw result.error
    } catch (e) {
      setError(
        !configured
          ? 'Sign-in is not configured here. You can still explore the demo.'
          : e &&
              typeof e === 'object' &&
              'message' in e &&
              /invalid login/i.test(String(e.message))
            ? 'That email and password do not match. Please try again.'
            : 'We could not sign you in. Check your details and connection, then try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="login-page">
      <section className="login-story">
        <Brand />
        <div className="login-story-copy">
          <span className="eyebrow">SWEDISH & SPANISH, TOGETHER</span>
          <h1>
            A language.
            <br />A connection.
            <br />
            <em>A little closer.</em>
          </h1>
          <p>
            For the words you want to share.
            <br />
            And the everyday moments between them.
          </p>
        </div>
        <WordPostcard />
        <span className="login-story-footer">
          MADE FOR TWO · OPEN TO DISCOVERY
        </span>
      </section>
      <section className="login-form-side">
        <div className="mobile-login-brand">
          <Brand />
        </div>
        <div className="login-form-wrap">
          <span className="eyebrow">YOUR LANGUAGE STUDIO</span>
          <h2>Good to have you here.</h2>
          <p>Pick up where your last little practice left off.</p>
          <form onSubmit={submit}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="button primary" disabled={busy}>
              {busy ? 'Signing in…' : 'Back to my desk'}
              <Icon name="arrow" />
            </button>
          </form>
          <div className="demo-invitation">
            <span>JUST LOOKING AROUND?</span>
            <p>
              Try the exercises with a fictional profile. No account needed.
            </p>
            <a className="button secondary" href="/?demo=es">
              Explore the app
              <Icon name="arrow" />
            </a>
          </div>
          <p className="login-note">
            HejHola is a personal language studio for two. Household accounts
            are set up privately.
          </p>
        </div>
        <footer>
          Svenska <span>↔</span> Español
        </footer>
      </section>
    </div>
  )
}
