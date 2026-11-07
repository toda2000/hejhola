import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/AuthProvider'
import { Confetti } from '../components/Confetti'
import { DUEL_SEGMENTS, fetchDuelResults, fetchDuelWords, getOrCreateDuel, submitDuelResult } from '../lib/duel'
import type { Duel as DuelRow, DuelGame, DuelResult } from '../lib/duel'
import { finishGame, pickDistractors, shuffleArr, submitAnswer } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { isAnswerCorrect } from '../lib/text'
import { speak } from '../lib/tts'
import type { Profile, SrsState, Word } from '../lib/types'
import { ErrorNotice } from '../components/UI'
import { errorMessage } from '../lib/data'
import { useLangs } from '../games/common'

const POINTS_PER_WORD = 10

export default function Duel() {
  const { session } = useAuth()
  const userId = session?.user.id
  const [duel, setDuel] = useState<DuelRow | null>(null)
  const [words, setWords] = useState<Word[]>([])
  const [srsByWord, setSrsByWord] = useState<Map<string, SrsState>>(new Map())
  const [results, setResults] = useState<DuelResult[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [playing, setPlaying] = useState<DuelGame | null>(null)
  const [justFinished, setJustFinished] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!userId) return
    setError(null)
    try {
      const d = await getOrCreateDuel()
      setDuel(d)
      const [w, r, p, srs] = await Promise.all([
        fetchDuelWords(d),
        fetchDuelResults(d.id),
        supabase.from('profiles').select('*').then((res) => { if (res.error) throw res.error; return (res.data as Profile[]) ?? [] }),
        supabase.from('srs_state').select('*').eq('user_id', userId).in('word_id', d.word_ids)
          .then((res) => { if (res.error) throw res.error; return (res.data as SrsState[]) ?? [] }),
      ])
      setWords(w)
      setResults(r)
      setProfiles(p.filter((x) => x.target_language))
      setSrsByWord(new Map(srs.map((s) => [s.word_id, s])))
    } catch (e) {
      setError(errorMessage(e, 'The duel could not be loaded. Please reconnect.'))
    }
  }, [userId])

  useEffect(() => {
    void load()
  }, [load])

  if (!session) return null

  if (error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-950 px-6 text-center">
        <ErrorNotice message={error} retry={load} />
        <Link to="/" className="mt-6 rounded-xl bg-slate-800 px-6 py-3 font-semibold text-slate-200">Back home</Link>
      </div>
    )
  }

  if (!duel) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950">
        <p className="text-slate-500">Loading duel...</p>
      </div>
    )
  }

  if (playing) {
    const segment = DUEL_SEGMENTS.find((s) => s.game === playing)!
    return (
      <DuelSegment
        words={words.slice(segment.from, segment.to)}
        srsByWord={srsByWord}
        game={playing}
        isLastSegment={results.filter((r) => r.user_id === session.user.id).length === DUEL_SEGMENTS.length - 1}
        onDone={async (score) => {
          await submitDuelResult(duel.id, session.user.id, playing, score)
          setPlaying(null)
          setJustFinished(true)
          await load()
        }}
      />
    )
  }

  const me = profiles.find((p) => p.id === session.user.id)
  const partner = profiles.find((p) => p.id !== session.user.id)
  const myResults = results.filter((r) => r.user_id === session.user.id)
  const partnerResults = results.filter((r) => partner && r.user_id === partner.id)
  const myTotal = myResults.reduce((s, r) => s + r.score, 0)
  const partnerTotal = partnerResults.reduce((s, r) => s + r.score, 0)
  const bothDone =
    myResults.length === DUEL_SEGMENTS.length && partnerResults.length === DUEL_SEGMENTS.length

  return (
    <div className="min-h-dvh bg-slate-950 px-6 pb-10 pt-8">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-slate-100">Daily duel</h1>
          <Link to="/" className="text-sm text-slate-400 hover:text-slate-200">Home</Link>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          {duel.week} · same 20 words, same 3 games. One try per game, new duel every day.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-center">
            <p className="text-sm font-semibold text-slate-300">{me?.display_name ?? 'You'}</p>
            <p className="mt-1 text-3xl font-extrabold text-amber-400">{myTotal}</p>
            <p className="text-xs text-slate-500">{myResults.length}/{DUEL_SEGMENTS.length} games</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-center">
            <p className="text-sm font-semibold text-slate-300">{partner?.display_name ?? 'Partner'}</p>
            <p className="mt-1 text-3xl font-extrabold text-rose-400">{partnerTotal}</p>
            <p className="text-xs text-slate-500">
              {partner ? `${partnerResults.length}/${DUEL_SEGMENTS.length} games` : 'not signed up yet'}
            </p>
          </div>
        </div>

        {bothDone && justFinished && <Confetti />}
        {bothDone && (
          <div className="mt-4 rounded-2xl border border-amber-400/50 bg-amber-400/10 p-4 text-center">
            <p className="font-bold text-amber-300">
              {myTotal === partnerTotal
                ? 'Draw. Nobody does the dishes.'
                : myTotal > partnerTotal
                  ? 'You win today!'
                  : `${partner?.display_name} wins today!`}
            </p>
            {myTotal !== partnerTotal && (
              <p className="mt-1 text-sm text-amber-200/80">
                {myTotal < partnerTotal ? me?.display_name ?? 'You' : partner?.display_name} does the dishes.
              </p>
            )}
          </div>
        )}

        <div className="mt-6 space-y-3">
          {DUEL_SEGMENTS.map((segment) => {
            const mine = myResults.find((r) => r.game_type === segment.game)
            const theirs = partnerResults.find((r) => r.game_type === segment.game)
            return (
              <div
                key={segment.game}
                className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <div>
                  <p className="font-semibold text-slate-200">{segment.label}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {segment.to - segment.from} words
                    {mine && ` · you: ${mine.score}`}
                    {theirs && ` · ${partner?.display_name}: ${theirs.score}`}
                  </p>
                </div>
                {mine ? (
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-400">Played</span>
                ) : (
                  <button
                    onClick={() => setPlaying(segment.game)}
                    className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 transition active:scale-95"
                  >
                    Play
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// One duel segment: a fixed word list played through one game mechanic.
function DuelSegment({
  words,
  srsByWord,
  game,
  isLastSegment,
  onDone,
}: {
  words: Word[]
  srsByWord: Map<string, SrsState>
  game: DuelGame
  isLastSegment: boolean
  onDone: (score: number) => Promise<void>
}) {
  const { session } = useAuth()
  const { target, native } = useLangs()
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)
  const [input, setInput] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [pickedLetters, setPickedLetters] = useState<number[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const sessionQueued = useRef(false)
  const startedAt = useRef(Date.now())

  const word = words[index]
  const options = useMemo(() => {
    if (!word || game !== 'choice') return []
    return shuffleArr([word, ...pickDistractors(words.filter((w) => w.id !== word.id), word, 3)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, game])
  const letters = useMemo(() => {
    if (!word || game !== 'scramble') return []
    const chars = word[target].toLowerCase().split('')
    let out = shuffleArr(chars)
    for (let i = 0; i < 10 && out.join('') === chars.join(''); i++) out = shuffleArr(chars)
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, game])

  if (!session || !word) return null

  function next(correct: boolean) {
    if (!session) return
    if (correct) playCorrect()
    else playWrong()
    submitAnswer(
      session.user.id,
      { word, srs: srsByWord.get(word.id) ?? null },
      correct ? 'good' : 'again',
      'duel',
      0,
    )
    setScore((s) => s + (correct ? POINTS_PER_WORD : 0))
    setCorrectCount((c) => c + (correct ? 1 : 0))
    setFeedback(correct ? 'correct' : 'wrong')
    // Hear the answer; the round waits for Continue so the audio isn't cut off.
    speak(word[target], target)
  }

  function advance() {
    if (!session || feedback === null) return
    setInput('')
    setPicked(null)
    setPickedLetters([])
    setFeedback(null)
    if (index + 1 >= words.length) {
      setSubmitting(true)
      void saveScore()
    } else {
      setIndex(index + 1)
    }
  }

  async function saveScore() {
    if (!session) return
    setSaveError(null); setSubmitting(true)
    if (!sessionQueued.current) { finishGame(session.user.id, 'duel', correctCount, correctCount * 2 + (isLastSegment ? 5 : 0), startedAt.current); sessionQueued.current = true }
    try { await onDone(score) } catch (e) { setSaveError(errorMessage(e, 'Your duel score has not synced. Keep this page open and retry.')) }
  }

  function submitTyped(e: FormEvent) {
    e.preventDefault()
    if (feedback !== null || input.trim() === '') return
    next([word[target], ...(word[target === 'sv' ? 'sv_answers' : 'es_answers'] ?? [])].some(answer => isAnswerCorrect(input, answer)))
  }

  function tapLetter(i: number) {
    if (pickedLetters.includes(i) || feedback !== null) return
    const nextPicked = [...pickedLetters, i]
    setPickedLetters(nextPicked)
    if (nextPicked.length === letters.length) {
      next(nextPicked.map((x) => letters[x]).join('') === word[target].toLowerCase())
    }
  }

  if (submitting) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950">
        {saveError ? <ErrorNotice message={saveError} retry={() => void saveScore()} /> : <p className="text-slate-400">Saving your score...</p>}
      </div>
    )
  }

  return (
    <div className="exercise-stage flex flex-col">
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span className="font-semibold text-rose-300">Duel</span>
        <span>{index + 1} / {words.length}</span>
        <span className="font-semibold text-amber-400">{score}</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-rose-400 transition-all"
          style={{ width: `${(index / words.length) * 100}%` }}
        />
      </div>

      {game === 'choice' && (
        <>
          <div className="flex flex-1 flex-col items-center justify-center">
            <p className="text-sm text-slate-500">Pick the translation</p>
            <p className="mt-3 text-center text-3xl font-bold text-slate-100">{word[native]}</p>
          </div>
          <div className="grid gap-3">
            {options.map((option) => {
              let style = 'border-slate-700 bg-slate-900 text-slate-200'
              if (picked !== null) {
                if (option.id === word.id) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                else if (option.id === picked) style = 'border-rose-500 bg-rose-500/15 text-rose-300'
              }
              return (
                <button
                  key={option.id}
                  onClick={() => {
                    if (picked !== null) return
                    setPicked(option.id)
                    next(option.id === word.id)
                  }}
                  className={`rounded-xl border px-4 py-4 text-lg font-semibold transition active:scale-[0.98] ${style}`}
                >
                  {option[target]}
                </button>
              )
            })}
          </div>
        </>
      )}

      {game === 'type' && (
        <>
          <div className="flex flex-1 flex-col items-center justify-center">
            <p className="text-sm text-slate-500">Write the translation</p>
            <p className="mt-3 text-center text-3xl font-bold text-slate-100">{word[native]}</p>
            {feedback === 'wrong' && (
              <p className="mt-4 text-lg font-semibold text-rose-400">
                Correct: <span className="text-emerald-300">{word[target]}</span>
              </p>
            )}
            {feedback === 'correct' && <p className="mt-4 text-lg font-semibold text-emerald-400">{word[target]}</p>}
          </div>
          <form onSubmit={submitTyped} className="space-y-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Type it..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-4 text-lg text-slate-100 placeholder-slate-500 outline-none focus:border-rose-400"
            />
            <button
              type="submit"
              disabled={feedback !== null || input.trim() === ''}
              className="w-full rounded-xl bg-rose-400 py-4 font-semibold text-slate-950 transition active:scale-95 disabled:opacity-40"
            >
              Check
            </button>
          </form>
        </>
      )}

      {game === 'scramble' && (
        <>
          <div className="flex flex-1 flex-col items-center justify-center">
            <p className="text-sm text-slate-500">Unscramble</p>
            <p className="mt-2 text-lg font-semibold text-slate-300">{word[native]}</p>
            <div className="mt-8 flex min-h-12 flex-wrap justify-center gap-1.5">
              {feedback === 'wrong' ? (
                <p className="text-2xl font-bold text-emerald-400">{word[target].toLowerCase()}</p>
              ) : (
                letters.map((_, slot) => (
                  <div
                    key={slot}
                    className="flex h-11 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-lg font-bold text-slate-100"
                  >
                    {pickedLetters[slot] !== undefined ? letters[pickedLetters[slot]] : ''}
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {letters.map((letter, i) => (
              <button
                key={i}
                onClick={() => tapLetter(i)}
                disabled={pickedLetters.includes(i) || feedback !== null}
                className="h-12 w-11 rounded-xl border border-slate-700 bg-slate-900 text-lg font-bold text-slate-100 transition active:scale-90 disabled:opacity-25"
              >
                {letter}
              </button>
            ))}
          </div>
          <button
            onClick={() => setPickedLetters(pickedLetters.slice(0, -1))}
            disabled={pickedLetters.length === 0 || feedback !== null}
            className="mt-3 self-center rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-300 disabled:opacity-40"
          >
            Undo
          </button>
        </>
      )}

      {feedback !== null && (
        <button
          onClick={advance}
          autoFocus
          className="mt-4 rounded-xl bg-rose-400 py-4 text-lg font-semibold text-slate-950 transition active:scale-[0.98]"
        >
          Continue
        </button>
      )}
    </div>
  )
}
