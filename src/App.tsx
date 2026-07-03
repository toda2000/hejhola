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
import MemoryMatch from './games/MemoryMatch'
import Scramble from './games/Scramble'
import Blitz from './games/Blitz'
import FallingWords from './games/FallingWords'
import Hangman from './games/Hangman'
import HearPick from './games/HearPick'
import Dictation from './games/Dictation'
import FocusDrill from './games/FocusDrill'
import Articles from './games/Articles'
import SentenceBuilder from './games/SentenceBuilder'
import BossFight from './games/BossFight'
import WordRain from './games/WordRain'
import Progress from './pages/Progress'
import Scoreboard from './pages/Scoreboard'
import Duel from './pages/Duel'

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
      <Route path="/games/memory" element={<MemoryMatch />} />
      <Route path="/games/scramble" element={<Scramble />} />
      <Route path="/games/blitz" element={<Blitz />} />
      <Route path="/games/falling" element={<FallingWords />} />
      <Route path="/games/hangman" element={<Hangman />} />
      <Route path="/games/hear" element={<HearPick />} />
      <Route path="/games/dictation" element={<Dictation />} />
      <Route path="/games/tricky" element={<FocusDrill mode="tricky" />} />
      <Route path="/games/starred" element={<FocusDrill mode="starred" />} />
      <Route path="/games/articles" element={<Articles />} />
      <Route path="/games/builder" element={<SentenceBuilder />} />
      <Route path="/games/boss" element={<BossFight />} />
      <Route path="/games/rain" element={<WordRain />} />
      <Route path="/progress" element={<Progress />} />
      <Route path="/scoreboard" element={<Scoreboard />} />
      <Route path="/duel" element={<Duel />} />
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
