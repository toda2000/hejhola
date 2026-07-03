import { useMemo, useState } from 'react'
import { pickDistractors, shuffleArr } from '../lib/game'
import { EmptyScreen, GameChrome, ResultScreen, useGameRound } from './common'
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

  if (game.phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (game.phase === 'empty') return <EmptyScreen />
  if (game.phase === 'done') return <ResultScreen stats={game.stats} />
  if (!game.item || !question) return null

  const answerId = game.item.word.id

  function choose(wordId: string) {
    if (picked !== null) return
    setPicked(wordId)
    setTimeout(() => {
      setPicked(null)
      game.answer(wordId === answerId ? 'good' : 'again')
    }, wordId === answerId ? 500 : 1200)
  }

  return (
    <GameChrome index={game.index} total={game.total}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">Pick the translation</p>
        <p className="mt-3 text-center text-3xl font-bold text-slate-100">
          {game.item.word[question.promptLang]}
        </p>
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
    </GameChrome>
  )
}
