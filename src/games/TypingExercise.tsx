import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { matchAnswer, blankSentence } from '../lib/text'
import type { AnswerMatch } from '../lib/text'
import { speak, useVoiceAvailable } from '../lib/tts'
import { LANGUAGE_NAMES } from '../lib/types'
import { Icon } from '../components/UI'
import { Mascot, useMascotKind } from '../components/Mascot'
import {
  CenterScreen,
  EmptyScreen,
  GameChrome,
  GameErrorScreen,
  ResultScreen,
  useGameRound,
} from './common'

export default function TypingExercise({
  mode,
}: {
  mode: 'translation' | 'blank' | 'dictation'
}) {
  const mascot = useMascotKind()
  const game = useGameRound(
    mode === 'translation'
      ? 'type_translation'
      : mode === 'blank'
        ? 'fill_blank'
        : 'dictation',
    mode === 'blank'
      ? (word) =>
          Boolean(
            word.sv_example &&
              word.es_example &&
              blankSentence(word.sv_example, word.sv) !== word.sv_example &&
              blankSentence(word.es_example, word.es) !== word.es_example,
          )
      : undefined,
  )
  const voice = useVoiceAvailable(game.target)
  const [input, setInput] = useState('')
  const [feedback, setFeedback] = useState<AnswerMatch | null>(null)
  const word = game.item?.word
  const expected = word?.[game.target] ?? ''
  const sentence =
    (game.target === 'sv' ? word?.sv_example : word?.es_example) ?? ''
  useEffect(() => {
    if (mode === 'dictation' && expected)
      speak(expected, game.target, 0.8, true)
  }, [mode, expected, game.target])
  if (game.phase === 'loading')
    return (
      <CenterScreen>
        <p>Getting your words ready.</p>
      </CenterScreen>
    )
  if (game.error)
    return <GameErrorScreen message={game.error} retry={game.retry} />
  if (game.phase === 'empty')
    return (
      <EmptyScreen
        message={
          mode === 'blank'
            ? 'No words with example sentences in your active packs. Add examples or try another exercise.'
            : undefined
        }
      />
    )
  if (game.phase === 'done') return <ResultScreen stats={game.stats} />
  if (!word) return null
  if (mode === 'dictation' && voice === false)
    return (
      <EmptyScreen message="No Spanish or Swedish voice for this exercise is available on your device. Try Type it instead." />
    )
  function submit(e: FormEvent) {
    e.preventDefault()
    if (feedback || !input.trim()) return
    setFeedback(matchAnswer(input, expected, mode === 'dictation', mode === 'translation' ? word?.[game.target === 'sv' ? 'sv_answers' : 'es_answers'] ?? [] : []))
    if (mode !== 'dictation') speak(expected, game.target, 0.9, true)
  }
  function next() {
    if (!feedback) return
    game.answer(feedback === 'correct' ? 'good' : 'again')
    setInput('')
    setFeedback(null)
  }
  return (
    <GameChrome index={game.index} total={game.total}>
      <div className="exercise-prompt">
        <span className="eyebrow">
          {mode === 'translation'
            ? `Write in ${LANGUAGE_NAMES[game.target]}`
            : mode === 'blank'
              ? 'A word in context'
              : `Listen · ${LANGUAGE_NAMES[game.target]}`}
        </span>
        {mode === 'dictation' ? (
          <button
            className="audio-prompt"
            onClick={() => speak(expected, game.target, 0.8, true)}
            aria-label="Play the word again"
          >
            <Icon name="audio" size={38} />
          </button>
        ) : (
          <div className="translation-scene">
            <Mascot kind={mascot} pose="idle" size={86} />
            <h1 lang={mode === 'blank' ? game.target : game.native}>
              {mode === 'blank'
                ? feedback
                  ? sentence
                  : blankSentence(sentence, expected)
                : word[game.native]}
            </h1>
          </div>
        )}
        <p>
          {mode === 'blank'
            ? `Hint: ${word[game.native]}`
            : mode === 'dictation'
              ? 'Listen again as often as you need.'
              : 'Take your time. Recall is where learning happens.'}
        </p>
      </div>
      <form onSubmit={submit} className="typing-form">
        <label htmlFor="practice-answer">
          {mode === 'dictation' ? 'What did you hear?' : 'Your answer'}
        </label>
        <input
          key={game.index}
          id="practice-answer"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          readOnly={!!feedback}
          autoFocus
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          placeholder={
            mode === 'blank'
              ? 'The missing word…'
              : `Type in ${LANGUAGE_NAMES[game.target]}…`
          }
        />
        {feedback && (
          <div className={`answer-feedback ${feedback}`} role="status">
            <strong>
              {feedback === 'correct'
                ? 'That’s it.'
                : feedback === 'close'
                  ? 'Almost. Notice the spelling or article.'
                  : 'A word to revisit.'}
            </strong>
            <p lang={game.target}>{expected}</p>
            {feedback !== 'correct' && (
              <small>
                We’ll review this again. Accents and letters can change meaning.
              </small>
            )}
            {mode === 'translation' && word[`${game.target}_example`] && (
              <blockquote lang={game.target}>
                {word[`${game.target}_example`]}
              </blockquote>
            )}
          </div>
        )}
        {feedback ? (
          <button type="button" className="button primary" onClick={next}>
            Continue <Icon name="arrow" />
          </button>
        ) : (
          <button className="button primary" disabled={!input.trim()}>
            Check answer
          </button>
        )}
      </form>
    </GameChrome>
  )
}
