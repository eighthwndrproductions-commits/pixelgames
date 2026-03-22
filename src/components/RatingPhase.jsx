import { useState } from 'react'
import DrawingCanvas from './DrawingCanvas'

export default function RatingPhase({ drawing, word, myGuess, round, totalRounds, onSubmitRating, drawerName }) {
  const [rating, setRating] = useState(0)

  const handleSubmit = () => {
    if (rating > 0) onSubmitRating(rating)
  }

  return (
    <div className="h-[100dvh] flex flex-col px-4 py-4 overflow-hidden">
      {/* Header */}
      <div className="text-center mb-2 shrink-0">
        <span className="text-xs text-ink-faint tracking-wide">{round}/{totalRounds}</span>
        <h2 className="text-lg font-light text-ink tracking-tight mt-0.5">rate the drawing</h2>
      </div>

      {/* Word + guess context */}
      <div className="text-center mb-3 shrink-0 space-y-1">
        <p className="text-[10px] uppercase tracking-[0.15em] text-ink-faint">
          {drawerName} had to draw
        </p>
        <p className="text-xl font-light text-ink lowercase">{word}</p>
        <p className="text-xs text-ink-faint">
          you guessed &ldquo;<span className="text-ink-light">{myGuess}</span>&rdquo;
        </p>
      </div>

      {/* Drawing */}
      <div className="flex-1 min-h-0 mb-4 max-h-[40vh]">
        <DrawingCanvas readOnly drawingData={drawing} className="h-full w-full" />
      </div>

      {/* Rating */}
      <div className="space-y-3 shrink-0">
        <p className="text-[10px] uppercase tracking-[0.15em] text-ink-faint text-center">
          how well did they draw it?
        </p>

        <div className="flex justify-center gap-3">
          {[1, 2, 3].map(n => (
            <button
              key={n}
              onClick={() => setRating(n)}
              className={`w-16 h-14 rounded-lg text-sm font-medium transition-all duration-150 active:scale-90 ${
                rating === n
                  ? 'bg-ink text-paper'
                  : 'border border-stroke text-ink-faint hover:border-ink-faint'
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="flex justify-between text-[10px] text-ink-faint px-4">
          <span>nope</span>
          <span>ok</span>
          <span>nailed it</span>
        </div>

        <button
          onClick={handleSubmit}
          disabled={rating === 0}
          className="w-full py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide transition-all duration-200 active:scale-[0.97] disabled:opacity-20"
        >
          Submit
        </button>
      </div>
    </div>
  )
}
