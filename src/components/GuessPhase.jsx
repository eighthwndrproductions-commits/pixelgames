import { useState, useRef, useEffect } from 'react'
import DrawingCanvas from './DrawingCanvas'

export default function GuessPhase({ opponentDrawing, wordLength, hasSpace, round, totalRounds, onSubmitGuess, player }) {
  const [text, setText] = useState('')
  const inputRef = useRef(null)
  const hasBoxes = wordLength > 0

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 200)
    return () => clearTimeout(t)
  }, [])

  const handleChange = (e) => {
    const val = e.target.value.toLowerCase().replace(/[^a-z ]/g, '')
    if (hasBoxes) {
      setText(val.replace(/\s/g, '').slice(0, wordLength))
    } else {
      setText(val)
    }
  }

  const isFilled = hasBoxes ? text.length === wordLength : text.trim().length > 0
  const letters = hasBoxes
    ? text.split('').concat(Array(Math.max(0, wordLength - text.length)).fill(''))
    : []

  const handleSubmit = () => {
    if (isFilled) onSubmitGuess(player, hasBoxes ? text : text.trim())
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && isFilled) handleSubmit()
  }

  const focusInput = () => inputRef.current?.focus()

  const boxSize = wordLength <= 5
    ? 'w-11 h-12 text-lg'
    : wordLength <= 8
      ? 'w-9 h-10 text-base'
      : wordLength <= 10
        ? 'w-7 h-9 text-sm'
        : 'w-6 h-8 text-xs'

  return (
    <div className="h-[100dvh] flex flex-col px-4 py-4 overflow-hidden">
      {/* Header */}
      <div className="text-center mb-3 shrink-0">
        <span className="text-xs text-ink-faint tracking-wide">{round}/{totalRounds}</span>
        <h2 className="text-xl font-light text-ink tracking-tight mt-0.5">what did they draw?</h2>
      </div>

      {/* Opponent's drawing — constrained to available space */}
      <div className="flex-1 min-h-0 mb-3 max-h-[50vh]">
        <DrawingCanvas readOnly drawingData={opponentDrawing} className="h-full w-full" />
      </div>

      {/* Guess area */}
      <div className="space-y-3 shrink-0">
        {hasBoxes ? (
          <>
            <div className="text-center">
              <span className="text-[10px] uppercase tracking-[0.15em] text-ink-faint">
                {wordLength} letters{hasSpace ? ' (two words)' : ''}
              </span>
            </div>

            {/* Hidden input for keyboard */}
            <input
              ref={inputRef}
              type="text"
              inputMode="text"
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              maxLength={wordLength}
              className="absolute opacity-0 pointer-events-none"
              style={{ left: '-9999px' }}
              aria-label="Type your guess"
            />

            {/* Visual boxes */}
            <div className="flex justify-center gap-1.5 flex-wrap cursor-text" onClick={focusInput}>
              {letters.map((letter, i) => (
                <div
                  key={i}
                  className={`${boxSize} rounded-md border flex items-center justify-center font-mono lowercase select-none transition-all duration-150 ${
                    letter
                      ? 'border-ink bg-ink/5 text-ink'
                      : i === text.length
                        ? 'border-ink ring-1 ring-ink/20'
                        : 'border-stroke'
                  }`}
                >
                  {letter || <span className="text-stroke">&middot;</span>}
                </div>
              ))}
            </div>
          </>
        ) : (
          /* Fallback: regular text input if word length unknown */
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="your guess..."
            autoCapitalize="none"
            autoComplete="off"
            className="w-full px-4 py-3 rounded-lg border border-stroke bg-transparent text-center text-sm placeholder:text-ink-faint/40 focus:border-ink focus:outline-none transition-colors"
            maxLength={30}
          />
        )}

        <button
          onClick={handleSubmit}
          disabled={!isFilled}
          className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide transition-all duration-200 active:scale-[0.97] disabled:opacity-20"
        >
          Submit
        </button>
      </div>
    </div>
  )
}
