import { useRef, useCallback } from 'react'
import DrawingCanvas from './DrawingCanvas'

export default function DrawingPhase({ word, timeRemaining, drawTime = 30, round, totalRounds, onSubmitDrawing, player }) {
  const drawingRef = useRef([])

  const handleDrawingChange = useCallback((data) => {
    drawingRef.current = data
  }, [])

  const handleDone = () => {
    onSubmitDrawing(player, drawingRef.current || [], timeRemaining)
  }

  const fraction = timeRemaining / drawTime
  const urgency = timeRemaining <= 5
  const barColor = urgency
    ? 'bg-warm'
    : timeRemaining <= 10
      ? 'bg-accent-soft'
      : 'bg-ink'

  return (
    <div className="h-[100dvh] flex flex-col px-4 py-3 overflow-hidden">
      {/* Time bar */}
      <div className="shrink-0 mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-ink-faint tracking-wide">{round}/{totalRounds}</span>
          <span className={`text-xs font-mono tabular-nums ${urgency ? 'text-warm' : 'text-ink-faint'}`}>
            {timeRemaining}
          </span>
        </div>
        <div className="w-full h-[3px] bg-stroke rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-linear ${barColor}`}
            style={{ width: `${fraction * 100}%` }}
          />
        </div>
      </div>

      {/* Word */}
      <div className="text-center mb-3 shrink-0">
        <p className="text-[10px] uppercase tracking-[0.2em] text-ink-faint mb-0.5">draw this</p>
        <h2 className="text-2xl font-light text-ink tracking-tight lowercase">
          {word}
        </h2>
      </div>

      {/* Canvas — fixed height so it doesn't push the button off screen */}
      <div className="flex-1 min-h-0 mb-3">
        <DrawingCanvas
          onDrawingChange={handleDrawingChange}
          className="h-full"
        />
      </div>

      {/* Done — z-index and pointer-events to ensure it's always tappable */}
      <button
        onClick={handleDone}
        onTouchEnd={(e) => { e.preventDefault(); handleDone() }}
        className="w-full shrink-0 py-3.5 rounded-lg bg-ink text-paper text-sm font-medium tracking-wide transition-all duration-200 active:scale-[0.97] relative z-10"
      >
        Done
      </button>
    </div>
  )
}
