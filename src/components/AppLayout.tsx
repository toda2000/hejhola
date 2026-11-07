import { useEffect, useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { isDemo } from '../lib/supabase'
import { Brand, Icon } from './UI'
import SyncStatus from './SyncStatus'

const links = [
  { to: '/', label: 'Today', icon: 'home' },
  { to: '/practice', label: 'Practice', icon: 'practice' },
  { to: '/packs', label: 'Words', icon: 'words' },
  { to: '/progress', label: 'Progress', icon: 'progress' },
  { to: '/scoreboard', label: 'Together', icon: 'together' },
]
export default function AppLayout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth()
  const location = useLocation()
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  const learning = profile?.target_language === 'sv' ? 'Swedish' : 'Spanish'
  const activeFor = (to: string, active: boolean) =>
    active ||
    (to === '/practice' &&
      (location.pathname.startsWith('/games/') ||
        location.pathname === '/flashcards')) ||
    (to === '/scoreboard' && location.pathname === '/duel')
  const navigation = links.map((link) => (
    <NavLink
      key={link.to}
      to={link.to}
      end={link.to === '/'}
      className={({ isActive }) =>
        'nav-item ' + (activeFor(link.to, isActive) ? 'active' : '')
      }
    >
      <Icon name={link.icon} size={19} />
      <span>{link.label}</span>
    </NavLink>
  ))
  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <div className="header-inner">
          <NavLink to="/" className="brand-link" aria-label="HejHola home">
            <Brand />
          </NavLink>
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation}
          </nav>
          <div className="header-actions">
            <NavLink
              to="/settings"
              className="icon-button"
              aria-label="Settings"
            >
              <Icon name="settings" />
            </NavLink>
            <details className="account-menu" key={location.pathname}>
              <summary aria-label="Account menu">
                <span className="avatar">
                  {profile?.display_name.slice(0, 1)}
                </span>
                <span className="account-name">{profile?.display_name}</span>
                <Icon name="chevron" size={14} />
              </summary>
              <div className="account-dropdown">
                <span>
                  Signed in as <strong>{profile?.display_name}</strong>
                </span>
                <button onClick={() => void signOut()}>
                  <Icon name="logout" size={17} />
                  Sign out
                </button>
              </div>
            </details>
          </div>
        </div>
      </header>
      <div className="workspace-meta">
        <div className="workspace-language">
          <span
            className={'flag flag-' + (profile?.target_language ?? 'es')}
            aria-hidden="true"
          />
          <span>{learning}</span>
          {isDemo && <span className="demo-badge">Demo · sample data</span>}
        </div>
        <div className="workspace-status">
          {isDemo && (
            <a
              href={
                '/?demo=' + (profile?.target_language === 'es' ? 'sv' : 'es')
              }
            >
              Try {learning === 'Spanish' ? 'Swedish' : 'Spanish'}
            </a>
          )}
          {!online && <span className="offline-label">Offline</span>}
          <SyncStatus />
        </div>
      </div>
      <main id="main-content" className="app-main" key={profile?.id}>
        {children}
      </main>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navigation}
      </nav>
    </div>
  )
}
