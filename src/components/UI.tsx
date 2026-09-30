import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    star: (
      <path d="m12 2 3 6.3 6.9 1-5 4.9 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-5-4.9 6.9-1Z" />
    ),
    home: (
      <>
        <path d="m3 10 9-7 9 7v10H3Z" />
        <path d="M9 20v-7h6v7" />
      </>
    ),
    practice: (
      <>
        <rect x="4" y="3" width="14" height="18" rx="2" />
        <path d="M8 8h6M8 12h6M8 16h3" />
      </>
    ),
    words: (
      <>
        <path d="M3 4h6c2 0 3 1 3 3v14c0-2-2-3-4-3H3ZM21 4h-6c-2 0-3 1-3 3v14c0-2 2-3 4-3h5Z" />
      </>
    ),
    progress: (
      <>
        <path d="M4 20V11M10 20V4M16 20v-8M22 20H2" />
      </>
    ),
    together: (
      <>
        <circle cx="8" cy="7" r="3" />
        <circle cx="18" cy="8" r="2" />
        <path d="M2 20v-3a6 6 0 0 1 12 0v3M17 13a5 5 0 0 1 5 5v2" />
      </>
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    chevron: <path d="m9 6 6 6-6 6" />,
    audio: (
      <>
        <path d="M4 9v6h4l5 4V5L8 9ZM17 8a6 6 0 0 1 0 8M20 5a10 10 0 0 1 0 14" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    settings: (
      <>
        <path d="M4 7h16M4 17h16" />
        <circle cx="9" cy="7" r="3" />
        <circle cx="16" cy="17" r="3" />
      </>
    ),
    write: (
      <>
        <path d="m16 3 5 5-12 12-6 1 1-6Z" />
        <path d="m13 6 5 5M3 21h18" />
      </>
    ),
    layers: (
      <>
        <rect x="3" y="3" width="13" height="16" rx="2" />
        <path d="M7 7h5M7 11h5M19 6h2v15H8" />
      </>
    ),
    chat: <path d="M4 4h16v12H9l-5 4ZM8 8h8M8 12h5" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    flame: (
      <path d="M12 3c1 6 7 7 7 12a7 7 0 0 1-14 0c0-3 2-5 3-6 0 4 3 4 3 2 0-3 1-4 1-8Z" />
    ),
    logout: (
      <>
        <path d="M9 3H4v18h5M9 12h12m-5-5 5 5-5 5" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    shuffle: (
      <>
        <path d="M3 6h3c5 0 6 12 11 12h4m-4-4 4 4-4 4M3 18h3c2 0 3-3 4-5m3-4c1-2 2-3 4-3h4m-4-4 4 4-4 4" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
        <path d="m12 12 8-8" />
      </>
    ),
    bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7Z" />,
    search: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 6 6" />
      </>
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] ?? paths.practice}
    </svg>
  )
}
export function Brand() {
  return (
    <span className="brand">
      <svg
        className="brand-mark"
        width="31"
        height="31"
        viewBox="0 0 32 32"
        aria-hidden="true"
      >
        <path fill="currentColor" d="M3 3h22v20H12l-9 7V3Z" />
        <path stroke="white" strokeWidth="2.3" d="M10 8v11m9-11v11M10 13h9" />
      </svg>
      <span>
        Hej<span className="brand-accent">Hola</span>
      </span>
    </span>
  )
}
export function ErrorNotice({
  message,
  retry,
}: {
  message: string
  retry?: () => void
}) {
  return (
    <div className="error-notice" role="alert">
      <strong>Something could not load</strong>
      <p>{message}</p>
      <div className="error-actions">
        {retry && (
          <button className="button secondary" onClick={retry}>
            Try again
          </button>
        )}
        <Link to="/">Back home</Link>
      </div>
    </div>
  )
}
export function Loading({
  text = 'Getting your practice ready…',
}: {
  text?: string
}) {
  return (
    <div className="loading-view" role="status">
      <span className="loading-orbit" />
      <p>{text}</p>
    </div>
  )
}
