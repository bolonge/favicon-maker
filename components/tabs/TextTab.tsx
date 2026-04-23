'use client'

import { useRef, useState, useEffect, ChangeEvent } from 'react'

interface TextTabProps {
  onCanvasReady: (canvas: HTMLCanvasElement) => void
}

type FontOption = 'sans' | 'serif' | 'mono'

const FONT_MAP: Record<FontOption, string> = {
  sans: 'Inter, system-ui, sans-serif',
  serif: 'Georgia, serif',
  mono: 'monospace',
}

function renderText(
  canvas: HTMLCanvasElement,
  text: string,
  font: FontOption,
  fgColor: string,
  bgColor: string
) {
  const size = 48
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Fill background
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, size, size)

  if (!text) return

  // Auto-fit font size starting at 30px
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = fgColor

  let fontSize = 30
  const minFontSize = 8
  while (fontSize >= minFontSize) {
    ctx.font = `bold ${fontSize}px ${FONT_MAP[font]}`
    const metrics = ctx.measureText(text)
    if (metrics.width <= size - 4) break
    fontSize -= 1
  }

  ctx.fillText(text, size / 2, size / 2)
}

export default function TextTab({ onCanvasReady }: TextTabProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [text, setText] = useState('Fav')
  const [font, setFont] = useState<FontOption>('sans')
  const [fgColor, setFgColor] = useState('#ffffff')
  const [bgColor, setBgColor] = useState('#111111')

  function render(
    t: string,
    f: FontOption,
    fg: string,
    bg: string
  ) {
    const canvas = canvasRef.current
    if (!canvas) return
    renderText(canvas, t, f, fg, bg)
    onCanvasReady(canvas)
  }

  // Render on mount
  useEffect(() => {
    render(text, font, fgColor, bgColor)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleTextChange(e: ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    setText(val)
    render(val, font, fgColor, bgColor)
  }

  function handleFontChange(f: FontOption) {
    setFont(f)
    render(text, f, fgColor, bgColor)
  }

  function handleFgChange(e: ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    setFgColor(val)
    render(text, font, val, bgColor)
  }

  function handleBgChange(e: ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    setBgColor(val)
    render(text, font, fgColor, val)
  }

  return (
    <div className="flex flex-col gap-4">
      <canvas ref={canvasRef} width={48} height={48} className="hidden" />

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
          Text <span className="text-neutral-400 font-normal">(max 3 chars recommended)</span>
        </label>
        <input
          type="text"
          value={text}
          onChange={handleTextChange}
          placeholder="e.g. Fav"
          maxLength={5}
          className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-neutral-600 dark:bg-neutral-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-neutral-400"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Font</label>
        <div className="flex gap-2">
          {(['sans', 'serif', 'mono'] as FontOption[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => handleFontChange(f)}
              className={`flex-1 rounded-md border px-3 py-1.5 text-sm transition-colors
                ${font === f
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                }`}
              style={{ fontFamily: FONT_MAP[f] }}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="fg-color" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Foreground
          </label>
          <div className="flex items-center gap-2">
            <input
              id="fg-color"
              type="color"
              value={fgColor}
              onChange={handleFgChange}
              className="h-9 w-12 cursor-pointer rounded border border-neutral-300 p-0.5 dark:border-neutral-600"
            />
            <span className="text-sm text-neutral-500 dark:text-neutral-400 font-mono">{fgColor}</span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="bg-color" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            Background
          </label>
          <div className="flex items-center gap-2">
            <input
              id="bg-color"
              type="color"
              value={bgColor}
              onChange={handleBgChange}
              className="h-9 w-12 cursor-pointer rounded border border-neutral-300 p-0.5 dark:border-neutral-600"
            />
            <span className="text-sm text-neutral-500 dark:text-neutral-400 font-mono">{bgColor}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
