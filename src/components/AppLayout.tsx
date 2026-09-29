import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { isDemo } from '../lib/supabase'
import { Brand, Icon } from './UI'
import SyncStatus from './SyncStatus'
const links = [
  { to: '/', label: 'Your desk', icon: 'home' },
  { to: '/practice', label: 'Practice', icon: 'practice' },
  { to: '/packs', label: 'Word collection', icon: 'words' },
  { to: '/progress', label: 'Your progress', icon: 'progress' },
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
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])
  const learning = profile?.target_language === 'sv' ? 'Swedish' : 'Spanish'
  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar">
        <NavLink to="/" className="brand-link">
          <Brand />
          <span>LANGUAGE, TOGETHER</span>
        </NavLink>
        <div className="sidebar-language">
          <span className="language-symbol">
            {profile?.target_language === 'sv' ? 'å' : 'ñ'}
          </span>
          <div>
            <span>YOUR LANGUAGE</span>
            <strong>{learning}</strong>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `nav-item ${isActive || (link.to === '/practice' && (location.pathname.startsWith('/games/') || location.pathname === '/flashcards')) || (link.to === '/scoreboard' && location.pathname === '/duel') ? 'active' : ''}`
              }
            >
              <Icon name={link.icon} />
              <span>{link.label}</span>
              <span className="nav-dot" />
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="little-star">✳</span>
          <p>
            A language is a way
            <br />
            to feel more at home.
          </p>
          <span>SVENSKA ↔ ESPAÑOL</span>
        </div>
        <div className="sidebar-profile">
          <span className="avatar">{profile?.display_name.slice(0, 1)}</span>
          <div>
            <strong>{profile?.display_name}</strong>
            <button onClick={() => void signOut()}>Sign out</button>
          </div>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <span className="desktop-greeting">
            Your language, a little closer.
          </span>
          <NavLink to="/" className="mobile-brand">
            <Brand />
          </NavLink>
          <div className="topbar-right">
            {isDemo && <span className="demo-badge">Interactive demo</span>}
            {!online && <span className="demo-badge">Offline</span>}
            <SyncStatus />
            <NavLink
              to="/settings"
              className="icon-button"
              aria-label="Settings"
            >
              <Icon name="settings" />
            </NavLink>
          </div>
        </header>
        {isDemo && (
          <div className="demo-strip">
            Explore with fictional profiles. Your real account is untouched.
            <a
              href={`/?demo=${profile?.target_language === 'es' ? 'sv' : 'es'}`}
            >
              Try {learning === 'Spanish' ? 'Swedish' : 'Spanish'} ↗
            </a>
          </div>
        )}
        <main id="main-content" className="app-main" key={profile?.id}>
          {children}
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/'}
            className={({ isActive }) => (isActive || (link.to === '/practice' && (location.pathname.startsWith('/games/') || location.pathname === '/flashcards')) || (link.to === '/scoreboard' && location.pathname === '/duel') ? 'active' : '')}
          >
            <Icon name={link.icon} />
            <span>
              {link.label === 'Word collection'
                ? 'Words'
                : link.label === 'Your progress'
                  ? 'Progress'
                  : link.label === 'Your desk'
                    ? 'Desk'
                    : link.label}
            </span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
