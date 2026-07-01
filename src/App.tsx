import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Packs from './pages/Packs'
import Flashcards from './pages/Flashcards'

function Shell() {
  const { session, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950">
        <p className="text-slate-500">Loading...</p>
      </div>
    )
  }

  if (!session) return <Login />
  if (!profile || !profile.target_language) return <Onboarding />

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/packs" element={<Packs />} />
      <Route path="/flashcards" element={<Flashcards />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </BrowserRouter>
  )
}
