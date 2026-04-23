'use client'

import { useRef, useState, useEffect, MouseEvent } from 'react'

interface DrawTabProps {
  onCanvasReady: (canvas: HTMLCanvasElement) => void
}

const CANVAS_SIZE = 48
const DISPLAY_SIZE = 240
const SCALE = DISPLAY_SIZE / CANVAS_SIZE // 5

export default function DrawTab({ onCanvasReady }: DrawTabProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [color, setColor] = useState('#111111')
  const [eraser, setEraser] = useState(false)
  const [showGrid, setShowGrid] = useState(false)
  const isDrawing = useRef(false)
  // Refs so paintPixel always reads current tool state without stale closures
  const colorRef = useRef(color)
  const eraserRef = useRef(eraser)

  // Initialize canvas on mount
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    onCanvasReady(canvas)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function getPixelPos(e: MouseEvent<HTMLCanvasElement>): { x: number; y: number } {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) / DISPLAY_SIZE) * CANVAS_SIZE)
    const y = Math.floor(((e.clientY - rect.top) / DISPLAY_SIZE) * CANVAS_SIZE)
    return {
      x: Math.max(0, Math.min(CANVAS_SIZE - 1, x)),
      y: Math.max(0, Math.min(CANVAS_SIZE - 1, y)),
    }
  }

  function paintPixel(e: MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { x, y } = getPixelPos(e)
    ctx.fillStyle = eraserRef.current ? '#ffffff' : colorRef.current
    ctx.fillRect(x, y, 1, 1)
  }

  function handleMouseDown(e: MouseEvent<HTMLCanvasElement>) {
    isDrawing.current = true
    paintPixel(e)
  }

  function handleMouseMove(e: MouseEvent<HTMLCanvasElement>) {
    if (!isDrawing.current) return
    paintPixel(e)
  }

  function handleMouseUp() {
    if (!isDrawing.current) return
    isDrawing.current = false
    const canvas = canvasRef.current
    if (canvas) onCanvasReady(canvas)
  }

  function handleMouseLeave() {
    if (isDrawing.current) {
      isDrawing.current = false
      const canvas = canvasRef.current
      if (canvas) onCanvasReady(canvas)
    }
  }

  // Fix 1: catch mouseup when pointer leaves browser window
  useEffect(() => {
    function handleWindowMouseUp() {
      if (!isDrawing.current) return
      isDrawing.current = false
      const canvas = canvasRef.current
      if (canvas) onCanvasReady(canvas)
    }
    window.addEventListener('mouseup', handleWindowMouseUp)
    return () => window.removeEventListener('mouseup', handleWindowMouseUp)
  }, [onCanvasReady])

  function handleClear() {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
    onCanvasReady(canvas)
  }

  // Generate grid lines as a repeating CSS background
  const gridStyle = showGrid
    ? {
        backgroundImage: `repeating-linear-gradient(to right, rgba(0,0,0,0.2) 0px, rgba(0,0,0,0.2) 1px, transparent 1px, transparent ${SCALE}px),
          repeating-linear-gradient(to bottom, rgba(0,0,0,0.2) 0px, rgba(0,0,0,0.2) 1px, transparent 1px, transparent ${SCALE}px)`,
        backgroundSize: `${SCALE}px ${SCALE}px`,
      }
    : {}

  return (
    <div className="flex flex-col gap-4">
      {/* Drawing canvas */}
      <div className="relative inline-block" style={{ width: DISPLAY_SIZE, height: DISPLAY_SIZE }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          style={{
            width: DISPLAY_SIZE,
            height: DISPLAY_SIZE,
            imageRendering: 'pixelated',
            cursor: eraser ? 'cell' : 'crosshair',
          }}
          className="border border-neutral-300 dark:border-neutral-600 block"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        />
        {/* Grid overlay */}
        {showGrid && (
          <div
            className="pointer-events-none absolute inset-0"
            style={gridStyle}
          />
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Color picker */}
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Color</label>
          <input
            type="color"
            value={color}
            onChange={(e) => { colorRef.current = e.target.value; eraserRef.current = false; setColor(e.target.value); setEraser(false) }}
            className="h-9 w-12 cursor-pointer rounded border border-neutral-300 p-0.5 dark:border-neutral-600"
          />
        </div>

        {/* Eraser toggle */}
        <button
          type="button"
          onClick={() => setEraser((v) => { eraserRef.current = !v; return !v })}
          className={`rounded-md border px-3 py-1.5 text-sm transition-colors
            ${eraser
              ? 'border-neutral-900 bg-neutral-900 text-white'
              : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
        >
          {eraser ? 'Eraser ON' : 'Eraser'}
        </button>

        {/* Grid toggle */}
        <button
          type="button"
          onClick={() => setShowGrid((v) => !v)}
          className={`rounded-md border px-3 py-1.5 text-sm transition-colors
            ${showGrid
              ? 'border-neutral-900 bg-neutral-900 text-white'
              : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
        >
          {showGrid ? 'Grid ON' : 'Grid'}
        </button>

        {/* Clear button */}
        <button
          type="button"
          onClick={handleClear}
          className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50 transition-colors dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
        >
          Clear
        </button>
      </div>
    </div>
  )
}
