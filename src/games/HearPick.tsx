import { useEffect, useMemo, useState } from 'react'
import { pickDistractors, shuffleArr } from '../lib/game'
import { speak, useVoiceAvailable } from '../lib/tts'
import { GameErrorScreen, CenterScreen, EmptyScreen, GameChrome, ResultScreen, useGameRound } from './common'

export default function HearPick() {
  const game = useGameRound('hear_pick')
  const voice = useVoiceAvailable(game.target)
  const [picked, setPicked] = useState<string | null>(null)

  const options = useMemo(() => {
    if (!game.item) return []
    return shuffleArr([game.item.word, ...pickDistractors(game.pool, game.item.word, 3)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.item])

  // Speak each new word automatically; the button replays it.
  useEffect(() => {
    if (game.item) speak(game.item.word[game.target], game.target, 0.9, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.item])

  if (game.phase === 'loading') return <CenterScreen><p className="text-slate-400">Loading...</p></CenterScreen>
  if (game.error) return <GameErrorScreen message={game.error} retry={game.retry} />
  if (voice === false) return <EmptyScreen message="Your device has no voice for this language. Try a reading exercise instead." />
  if (game.phase === 'empty') return <EmptyScreen />
  if (game.phase === 'done') return <ResultScreen stats={game.stats} />
  if (!game.item) return null

  const answerId = game.item.word.id
  const target = game.target

  function choose(wordId: string) {
    if (picked !== null || !game.item) return
    setPicked(wordId)
    setTimeout(() => {
      setPicked(null)
      game.answer(wordId === answerId ? 'good' : 'again')
    }, wordId === answerId ? 500 : 1400)
  }

  return (
    <GameChrome index={game.index} total={game.total}>
      <div className="flex flex-1 flex-col items-center justify-center">
        <p className="text-sm text-slate-500">What do you hear?</p>
        <button
          onClick={() => speak(game.item!.word[target], target, 0.9, true)}
          className="mt-6 flex h-24 w-24 items-center justify-center rounded-full border-2 border-amber-400/60 bg-amber-400/10 text-4xl transition active:scale-90"
          aria-label="Play the word again"
        >
          <svg viewBox="0 0 24 24" className="h-10 w-10 fill-amber-400">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
          </svg>
        </button>
        <p className="mt-4 text-xs text-slate-500">Tap to hear it again</p>
        {picked !== null && (
          <p className="mt-3 text-sm text-slate-400">
            It means: <span className="font-semibold text-slate-200">{game.item.word[game.native]}</span>
          </p>
        )}
      </div>

      <div className="grid gap-3">
        {options.map((option) => {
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
              {option[target]}
            </button>
          )
        })}
      </div>
    </GameChrome>
  )
}
