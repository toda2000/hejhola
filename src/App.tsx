import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import AppErrorBoundary from './components/AppErrorBoundary'
import AppLayout from './components/AppLayout'
import { ErrorNotice, Loading } from './components/UI'
import Login from './pages/Login'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
const Practice = lazy(() => import('./pages/Practice'))
const Stories = lazy(() => import('./pages/Stories'))
const Speaking = lazy(() => import('./pages/Speaking'))
const Interpreter = lazy(() => import('./pages/Interpreter'))
const Settings = lazy(() => import('./pages/Settings'))
const Packs = lazy(() => import('./pages/Packs'))
const PackDetail = lazy(() => import('./pages/PackDetail'))
const Flashcards = lazy(() => import('./pages/Flashcards'))
const Progress = lazy(() => import('./pages/Progress'))
const Scoreboard = lazy(() => import('./pages/Scoreboard'))
const Duel = lazy(() => import('./pages/Duel'))
const MultipleChoice = lazy(() => import('./games/MultipleChoice'))
const TypeTranslation = lazy(() => import('./games/TypeTranslation'))
const FillBlank = lazy(() => import('./games/FillBlank'))
const MemoryMatch = lazy(() => import('./games/MemoryMatch'))
const Scramble = lazy(() => import('./games/Scramble'))
const Blitz = lazy(() => import('./games/Blitz'))
const FallingWords = lazy(() => import('./games/FallingWords'))
const Hangman = lazy(() => import('./games/Hangman'))
const HearPick = lazy(() => import('./games/HearPick'))
const Dictation = lazy(() => import('./games/Dictation'))
const FocusDrill = lazy(() => import('./games/FocusDrill'))
const Articles = lazy(() => import('./games/Articles'))
const SentenceBuilder = lazy(() => import('./games/SentenceBuilder'))
const BossFight = lazy(() => import('./games/BossFight'))
const WordRain = lazy(() => import('./games/WordRain'))
function Shell() {
  const { session, profile, loading, error, refreshProfile } = useAuth()
  if (loading) return <Loading text="Opening your language studio…" />
  if (error)
    return (
      <ErrorNotice
        message={error}
        retry={() => {
          if (session) void refreshProfile().catch(() => {})
          else location.reload()
        }}
      />
    )
  if (!session) return <Login />
  if (!profile?.target_language) return <Onboarding />
  return (
    <AppLayout>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/practice/stories/:storyId?" element={<Stories />} />
          <Route path="/practice/speaking/:scenarioId?" element={<Speaking />} />
          <Route path="/practice/interpreter" element={<Interpreter />} />
          <Route path="/settings" element={<Settings />} />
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
          <Route
            path="/games/starred"
            element={<FocusDrill mode="starred" />}
          />
          <Route path="/games/articles" element={<Articles />} />
          <Route path="/games/builder" element={<SentenceBuilder />} />
          <Route path="/games/boss" element={<BossFight />} />
          <Route path="/games/rain" element={<WordRain />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/scoreboard" element={<Scoreboard />} />
          <Route path="/duel" element={<Duel />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AppLayout>
  )
}
export default function App() {
  return (
    <BrowserRouter>
      <AppErrorBoundary>
        <AuthProvider>
          <Shell />
        </AuthProvider>
      </AppErrorBoundary>
    </BrowserRouter>
  )
}
