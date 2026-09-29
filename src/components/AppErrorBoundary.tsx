import { Component } from 'react'
import type { ReactNode } from 'react'

export default class AppErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed)
      return (
        <div className="error-notice" role="alert">
          <strong>Let’s reopen your studio.</strong>
          <p>
            This page could not open. Reconnect and reload. Any queued practice
            stays on this device.
          </p>
          <button className="button primary" onClick={() => location.reload()}>
            Reload the app
          </button>
        </div>
      )
    return this.props.children
  }
}
