import { useState, useRef, useCallback } from 'react'

export function useDrawing(canvasRef) {
  const [color, setColor] = useState('#1F2937')
  const [lineWidth, setLineWidth] = useState(4)
  const [strokes, setStrokes] = useState([])
  const strokesRef = useRef([])
  const currentStrokeRef = useRef(null)
  const isDrawing = useRef(false)

  const getPoint = useCallback((e) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    let clientX, clientY
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      clientX = e.clientX
      clientY = e.clientY
    }
    // Store as 0-1 normalized coordinates
    return {
      x: (clientX - rect.left) / rect.width,
      y: (clientY - rect.top) / rect.height,
    }
  }, [canvasRef])

  const drawStroke = useCallback((ctx, stroke, w, h) => {
    if (!stroke || stroke.points.length < 2) return
    ctx.beginPath()
    ctx.strokeStyle = stroke.color
    ctx.lineWidth = stroke.width * Math.min(w, h) / 400 // scale line width relative to a 400px reference
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h)
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h)
    }
    ctx.stroke()
  }, [])

  const redrawAll = useCallback((allStrokes, current = null) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)
    allStrokes.forEach(s => drawStroke(ctx, s, w, h))
    if (current) drawStroke(ctx, current, w, h)
  }, [canvasRef, drawStroke])

  const startStroke = useCallback((e) => {
    e.preventDefault()
    isDrawing.current = true
    const point = getPoint(e)
    currentStrokeRef.current = { color, width: lineWidth, points: [point] }
  }, [color, lineWidth, getPoint])

  const continueStroke = useCallback((e) => {
    if (!isDrawing.current || !currentStrokeRef.current) return
    e.preventDefault()
    const point = getPoint(e)
    currentStrokeRef.current.points.push(point)
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)
    strokesRef.current.forEach(s => drawStroke(ctx, s, w, h))
    drawStroke(ctx, currentStrokeRef.current, w, h)
  }, [canvasRef, getPoint, drawStroke])

  const endStroke = useCallback((e) => {
    if (!isDrawing.current) return
    e?.preventDefault()
    isDrawing.current = false
    const stroke = currentStrokeRef.current
    currentStrokeRef.current = null
    if (stroke && stroke.points.length > 1) {
      setStrokes(prev => {
        const next = [...prev, stroke]
        strokesRef.current = next
        redrawAll(next)
        return next
      })
    }
  }, [redrawAll])

  const undo = useCallback(() => {
    setStrokes(prev => {
      const next = prev.slice(0, -1)
      strokesRef.current = next
      redrawAll(next)
      return next
    })
  }, [redrawAll])

  const clear = useCallback(() => {
    strokesRef.current = []
    setStrokes([])
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }, [canvasRef])

  const getDrawingData = useCallback(() => strokes, [strokes])

  const loadDrawing = useCallback((data) => {
    if (!data || data.length === 0) return
    strokesRef.current = data
    setStrokes(data)
    requestAnimationFrame(() => redrawAll(data))
  }, [redrawAll])

  return {
    color, setColor,
    lineWidth, setLineWidth,
    strokes,
    startStroke, continueStroke, endStroke,
    undo, clear,
    getDrawingData, loadDrawing,
  }
}
