import { useState } from 'react'
import type { FormEvent } from 'react'
import { blankSentence, isAnswerCorrect } from '../lib/text'
import { speak } from '../lib/tts'
import { CenterScreen, EmptyScreen, GameChrome, ResultScreen, useGameRound } from './common'

export default function FillBlank() {
  const game = useGameRound('fill_blank', (word) =>
    Boolean(word.sv_example && word.es_example),
  )
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null)

  if (game.phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (game.phase === 'empty') {
    return <EmptyScreen message="No due words with example sentences right now. Play the other games first." />
  }
  if (game.phase === 'done') return <ResultScreen stats={game.stats} />
  if (!game.item) return null

  const word = game.item.word
  const expected = word[game.target]
  const sentence = game.target === 'sv' ? word.sv_example! : word.es_example!

  function submit(e: FormEvent) {
    e.preventDefault()
    if (feedback !== null || input.trim() === '') return
    const correct = isAnswerCorrect(input, expected)
    setFeedback(correct ? 'correct' : 'wrong')
    // Reveal fills in the missing target word, so hear how it's pronounced.
    speak(expected, game.target)
    setTimeout(() => {
      setFeedback(null)
      setInput('')
      game.answer(correct ? 'good' : 'again')
    }, correct ? 700 : 1800)
  }

  return (
    <GameChrome index={game.index} total={game.total}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">Fill in the blank</p>
        <p className="mt-4 text-center text-2xl font-semibold leading-relaxed text-slate-100">
          {feedback === null ? blankSentence(sentence, expected) : sentence}
        </p>
        <p className="mt-4 text-sm text-slate-400">
          Hint: <span className="font-semibold text-slate-300">{word[game.native]}</span>
        </p>
        {feedback === 'correct' && <p className="mt-3 text-lg font-semibold text-emerald-400">Correct</p>}
        {feedback === 'wrong' && (
          <p className="mt-3 text-lg font-semibold text-rose-400">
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
          placeholder="The missing word..."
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
