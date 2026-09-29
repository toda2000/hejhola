import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, ReactNode> = {
    home: (
      <>
        <path d="m3 10 9-7 9 7v10H3Z" />
        <path d="M9 20v-7h6v7" />
      </>
    ),
    practice: (
      <>
        <rect x="3" y="4" width="13" height="16" rx="2" />
        <path d="M8 8h4M8 12h4M19 7v12" />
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
    arrow: (
      <>
        <path d="M5 12h14m-6-6 6 6-6 6" />
      </>
    ),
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
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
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
      HejHola<span className="brand-dot">.</span>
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
      <strong>A small pause.</strong>
      <p>{message}</p>
      {retry && (
        <button className="button secondary" onClick={retry}>
          Try again
        </button>
      )}
      <Link to="/">Back to your desk</Link>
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
export function WordPostcard({
  sv = 'hej',
  es = 'hola',
}: {
  sv?: string
  es?: string
}) {
  return (
    <div className="postcard-scene" aria-hidden="true">
      <div className="postcard-shadow" />
      <div className="postcard back">
        <span>One word at a time.</span>
        <svg viewBox="0 0 180 100">
          <path
            d="M0 70Q40 10 75 55T160 25M40 90Q80 35 160 55"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="130" cy="20" r="12" fill="none" stroke="currentColor" />
        </svg>
      </div>
      <div className="postcard front">
        <div className="postcard-top">
          <span>THE EVERYDAY COLLECTION</span>
          <div className="postage">
            SV
            <br />
            <b>↔</b>
            <br />
            ES
          </div>
        </div>
        <div className="postcard-word">
          <span lang="sv">{sv}</span>
          <em lang="es">{es}</em>
        </div>
        <div className="postcard-bottom">
          <span>SWEDISH / ESPAÑOL</span>
          <span>01 — 02</span>
        </div>
      </div>
      <div className="round-stamp">
        A LITTLE
        <br />
        <strong>CLOSER</strong>
        <br />
        EVERY DAY
      </div>
    </div>
  )
}
