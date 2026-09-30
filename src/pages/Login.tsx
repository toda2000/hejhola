import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, configured } from '../lib/supabase'
import { Mascot } from '../components/Mascot'
import { Brand, Icon } from '../components/UI'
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
      <header className="login-header">
        <Brand />
        <span>Swedish ↔ Spanish</span>
      </header>
      <div className="login-grid">
        <section className="login-intro">
          <p className="page-kicker">TWO LANGUAGES. EVERYDAY PRACTICE.</p>
          <div className="login-friends">
            <Mascot kind="moose" pose="idle" size={95} />
            <Mascot kind="llama" pose="idle" size={95} />
          </div>
          <h1>
            Hej.
            <br />
            <span lang="es">Hola.</span>
          </h1>
          <p>
            Learn the words you use. Practise listening, writing and everyday
            conversations in Swedish or Spanish.
          </p>
          <div className="language-notebook">
            <div className="notebook-header">
              <span>
                <span className="flag flag-sv" />
                Swedish
              </span>
              <span>
                <span className="flag flag-es" />
                Spanish
              </span>
            </div>
            {[
              ['hej', 'hola'],
              ['tack', 'gracias'],
              ['vi ses', 'nos vemos'],
            ].map(([sv, es]) => (
              <div className="notebook-row" key={sv}>
                <span lang="sv">{sv}</span>
                <span lang="es">{es}</span>
              </div>
            ))}
          </div>
          <div className="login-demo-links">
            <span>No account? Try a sample session.</span>
            <div>
              <a href="/?demo=es">
                Practise Spanish
                <Icon name="arrow" size={16} />
              </a>
              <a href="/?demo=sv">
                Practise Swedish
                <Icon name="arrow" size={16} />
              </a>
            </div>
          </div>
        </section>
        <section className="login-form-wrap">
          <span className="login-symbol">
            <Icon name="practice" size={26} />
          </span>
          <h2>Welcome back</h2>
          <p>Sign in to your saved words and progress.</p>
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
              {busy ? 'Signing in…' : 'Sign in'}
              <Icon name="arrow" size={18} />
            </button>
          </form>
          <p className="login-note">
            HejHola is a personal app. Household accounts are created privately.
          </p>
          <a className="login-mobile-demo" href="/?demo=es">
            Try the demo instead
            <Icon name="arrow" size={16} />
          </a>
        </section>
      </div>
      <footer className="login-footer">
        HejHola · Personal language practice
      </footer>
    </div>
  )
}
