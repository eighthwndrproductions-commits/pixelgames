import { useRef, useEffect } from 'react'
import { useDrawing } from '../hooks/useDrawing'

export default function DrawingCanvas({ onDrawingChange, readOnly = false, drawingData = null, className = '' }) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const drawing = useDrawing(canvasRef)
  const resizedRef = useRef(false)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect
        if (width > 0 && height > 0) {
          canvas.width = width
          canvas.height = height
          resizedRef.current = true
          if (readOnly && drawingData && drawingData.length > 0) {
            drawing.loadDrawing(drawingData)
          }
        }
      }
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [readOnly, drawingData])

  useEffect(() => {
    if (readOnly && drawingData && drawingData.length > 0 && resizedRef.current) {
      drawing.loadDrawing(drawingData)
    }
  }, [readOnly, drawingData])

  useEffect(() => {
    if (onDrawingChange && !readOnly) {
      onDrawingChange(drawing.strokes)
    }
  }, [drawing.strokes, onDrawingChange, readOnly])

  if (readOnly) {
    return (
      <div ref={containerRef} className={`canvas-container bg-white rounded-lg border border-stroke overflow-hidden aspect-[4/3] max-h-full mx-auto ${className}`}>
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>
    )
  }

  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      <div
        ref={containerRef}
        className="canvas-container bg-white rounded-lg border border-stroke overflow-hidden flex-1 min-h-0"
      >
        <canvas
          ref={canvasRef}
          className="block w-full h-full cursor-crosshair"
          onMouseDown={drawing.startStroke}
          onMouseMove={drawing.continueStroke}
          onMouseUp={drawing.endStroke}
          onMouseLeave={drawing.endStroke}
          onTouchStart={drawing.startStroke}
          onTouchMove={drawing.continueStroke}
          onTouchEnd={drawing.endStroke}
          onTouchCancel={drawing.endStroke}
        />
      </div>
      <Toolbar
        color={drawing.color}
        setColor={drawing.setColor}
        lineWidth={drawing.lineWidth}
        setLineWidth={drawing.setLineWidth}
        onUndo={drawing.undo}
        onClear={drawing.clear}
        canUndo={drawing.strokes.length > 0}
      />
    </div>
  )
}

const COLORS = [
  '#1a1a2e', '#6c5ce7', '#e17055', '#fdcb6e',
  '#00b894', '#0984e3', '#e84393', '#dfe6e9',
]

const WIDTHS = [
  { label: '\u2022', value: 2 },
  { label: '\u25CF', value: 5 },
  { label: '\u2B24', value: 10 },
]

function Toolbar({ color, setColor, lineWidth, setLineWidth, onUndo, onClear, canUndo }) {
  return (
    <div className="flex items-center justify-between gap-3 shrink-0 px-1">
      {/* Colors */}
      <div className="flex items-center gap-1">
        {COLORS.map(c => (
          <button
            key={c}
            onClick={() => setColor(c)}
            className={`w-6 h-6 rounded-full transition-all duration-150 active:scale-90 ${
              color === c
                ? 'ring-1 ring-offset-2 ring-ink/40 scale-110'
                : 'hover:scale-105'
            } ${c === '#dfe6e9' ? 'border border-stroke' : ''}`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>

      {/* Widths */}
      <div className="flex items-center gap-0.5 text-ink-faint">
        {WIDTHS.map(w => (
          <button
            key={w.value}
            onClick={() => setLineWidth(w.value)}
            className={`w-8 h-8 flex items-center justify-center rounded-md text-xs transition-all active:scale-90 ${
              lineWidth === w.value
                ? 'bg-ink text-paper'
                : 'hover:bg-paper-warm'
            }`}
          >
            {w.label}
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="w-8 h-8 flex items-center justify-center rounded-md text-ink-faint hover:text-ink hover:bg-paper-warm active:scale-90 transition-all disabled:opacity-20"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
          </svg>
        </button>
        <button
          onClick={onClear}
          disabled={!canUndo}
          className="w-8 h-8 flex items-center justify-center rounded-md text-warm/60 hover:text-warm hover:bg-warm/5 active:scale-90 transition-all disabled:opacity-20"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18" /><path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
