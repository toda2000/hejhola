import { useEffect, useMemo, useState } from 'react'
import { pickDistractors, shuffleArr } from '../lib/game'
import { playCorrect, playWrong } from '../lib/sound'
import { speak } from '../lib/tts'
import { GameErrorScreen, EmptyScreen, GameChrome, ResultScreen, useGameRound } from './common'
import { CenterScreen } from './common'

export default function MultipleChoice() {
  const game = useGameRound('multiple_choice')
  const [picked, setPicked] = useState<string | null>(null)

  const question = useMemo(() => {
    if (!game.item) return null
    const produce = Math.random() < 0.5
    const promptLang = produce ? game.native : game.target
    const answerLang = produce ? game.target : game.native
    const options = shuffleArr([game.item.word, ...pickDistractors(game.pool, game.item.word, 3)])
    return { promptLang, answerLang, options } as const
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.item])

  // Speak the target word when it's the visible prompt. When the prompt is the
  // native word the target is hidden among the options, so we hold the audio
  // until an answer is picked (see choose) to avoid giving it away.
  useEffect(() => {
    if (game.item && question && question.promptLang === game.target) {
      speak(game.item.word[game.target], game.target)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.item])

  if (game.phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (game.error) return <GameErrorScreen message={game.error} retry={game.retry} />
  if (game.phase === 'empty') return <EmptyScreen />
  if (game.phase === 'done') return <ResultScreen stats={game.stats} />
  if (!game.item || !question) return null

  const answerId = game.item.word.id
  const targetWord = game.item.word[game.target]
  const promptIsTarget = question.promptLang === game.target

  function choose(wordId: string) {
    if (picked !== null) return
    setPicked(wordId)
    // Instant feedback; the round waits on Continue so the audio can finish and
    // a wrong answer stays on screen while you study the correct one.
    if (wordId === answerId) playCorrect()
    else playWrong()
    // On native-prompt questions the target was hidden; now it's safe to hear it.
    if (!promptIsTarget) speak(targetWord, game.target)
  }

  function advance() {
    if (picked === null) return
    const grade = picked === answerId ? 'good' : 'again'
    setPicked(null)
    game.answer(grade, { silent: true })
  }

  return (
    <GameChrome index={game.index} total={game.total}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">Pick the translation</p>
        <p className="mt-3 text-center text-3xl font-bold text-slate-100">
          {game.item.word[question.promptLang]}
        </p>
        {promptIsTarget && (
          <button
            onClick={() => speak(targetWord, game.target)}
            className="mt-4 flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-slate-800 transition active:scale-90"
            aria-label="Hear the word"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-slate-300">
              <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
            </svg>
          </button>
        )}
      </div>

      <div className="grid gap-3">
        {question.options.map((option) => {
          let style = 'border-slate-700 bg-slate-900 text-slate-200'
          if (picked !== null) {
            if (option.id === answerId) style = 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
            else if (option.id === picked) style = 'border-rose-500 bg-rose-500/15 text-rose-300'
            else style = 'border-slate-800 bg-slate-900 text-slate-500'
          }
          return (
            <button
              key={option.id}
              onClick={() => choose(option.id)}
              className={`rounded-xl border px-4 py-4 text-lg font-semibold transition active:scale-[0.98] ${style}`}
            >
              {option[question.answerLang]}
            </button>
          )
        })}
      </div>

      {picked !== null && (
        <button
          onClick={advance}
          autoFocus
          className="mt-4 rounded-xl bg-amber-400 py-4 text-lg font-semibold text-slate-950 transition active:scale-[0.98]"
        >
          Continue
        </button>
      )}
    </GameChrome>
  )
}
