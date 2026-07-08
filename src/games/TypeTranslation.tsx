import { useState } from 'react'
import type { FormEvent } from 'react'
import { isAnswerCorrect } from '../lib/text'
import { speak } from '../lib/tts'
import { LANGUAGE_NAMES } from '../lib/types'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useGameRound } from './common'

export default function TypeTranslation() {
  const game = useGameRound('type_translation')
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)

  if (game.phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (game.phase === 'empty') return <EmptyScreen />
  if (game.phase === 'done') return <ResultScreen stats={game.stats} />
  if (!game.item) return null

  const expected = game.item.word[game.target]

  function submit(e: FormEvent) {
    e.preventDefault()
    if (feedback !== null || input.trim() === '') return
    const correct = isAnswerCorrect(input, expected)
    setFeedback(correct ? 'correct' : 'wrong')
    // Reveal is when the target word appears, so hear how it's pronounced.
    speak(expected, game.target)
    setTimeout(() => {
      setFeedback(null)
      setInput('')
      game.answer(correct ? 'good' : 'again')
    }, correct ? 600 : 1600)
  }

  return (
    <GameChrome index={game.index} total={game.total}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">Write in {LANGUAGE_NAMES[game.target]}</p>
        <p className="mt-3 text-center text-3xl font-bold text-slate-100">{game.item.word[game.native]}</p>
        {feedback === 'correct' && <p className="mt-4 text-lg font-semibold text-emerald-400">{expected}</p>}
        {feedback === 'wrong' && (
          <p className="mt-4 text-lg font-semibold text-rose-400">
            Correct: <span className="text-emerald-300">{expected}</span>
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
          placeholder={`Type it in ${LANGUAGE_NAMES[game.target]}...`}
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
