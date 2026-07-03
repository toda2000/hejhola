import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { isAnswerCorrect } from '../lib/text'
import { speak } from '../lib/tts'
import { LANGUAGE_NAMES } from '../lib/types'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useGameRound } from './common'

export default function Dictation() {
  const game = useGameRound('dictation')
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)

  useEffect(() => {
    if (game.item) speak(game.item.word[game.target], game.target, 0.8)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.item])

  if (game.phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (game.phase === 'empty') return <EmptyScreen />
  if (game.phase === 'done') return <ResultScreen stats={game.stats} />
  if (!game.item) return null

  const expected = game.item.word[game.target]
  const target = game.target

  function submit(e: FormEvent) {
    e.preventDefault()
    if (feedback !== null || input.trim() === '') return
    const correct = isAnswerCorrect(input, expected)
    setFeedback(correct ? 'correct' : 'wrong')
    setTimeout(() => {
      setFeedback(null)
      setInput('')
      game.answer(correct ? 'good' : 'again')
    }, correct ? 600 : 1800)
  }

  return (
    <GameChrome index={game.index} total={game.total}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">Type what you hear ({LANGUAGE_NAMES[target]})</p>
        <button
          onClick={() => speak(game.item!.word[target], target, 0.8)}
          className="mt-6 flex h-24 w-24 items-center justify-center rounded-full border-2 border-amber-400/60 bg-amber-400/10 transition active:scale-90"
          aria-label="Play the word again"
        >
          <svg viewBox="0 0 24 24" className="h-10 w-10 fill-amber-400">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
          </svg>
        </button>
        <p className="mt-4 text-xs text-slate-500">Tap to hear it again</p>
        {feedback === 'correct' && <p className="mt-4 text-lg font-semibold text-emerald-400">{expected}</p>}
        {feedback === 'wrong' && (
          <p className="mt-4 text-lg font-semibold text-rose-400">
            It was: <span className="text-emerald-300">{expected}</span>
          </p>
        )}
      </div>

      <form onSubmit={submit} className="space-y-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Type what you heard..."
          className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-4 text-lg text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={feedback !== null || input.trim() === ''}
          className="w-full rounded-xl bg-amber-400 py-4 font-semibold text-slate-950 transition active:scale-95 disabled:opacity-40"
        >
          Check
        </button>
      </form>
    </GameChrome>
  )
}
