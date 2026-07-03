import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Packs from './pages/Packs'
import PackDetail from './pages/PackDetail'
import Flashcards from './pages/Flashcards'
import MultipleChoice from './games/MultipleChoice'
import TypeTranslation from './games/TypeTranslation'
import FillBlank from './games/FillBlank'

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
      <Route path="/packs/:id" element={<PackDetail />} />
      <Route path="/flashcards" element={<Flashcards />} />
      <Route path="/games/choice" element={<MultipleChoice />} />
      <Route path="/games/type" element={<TypeTranslation />} />
      <Route path="/games/blank" element={<FillBlank />} />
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
