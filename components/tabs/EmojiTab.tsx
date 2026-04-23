'use client'

import { useRef, useState, useEffect, ChangeEvent } from 'react'

interface EmojiTabProps {
  onCanvasReady: (canvas: HTMLCanvasElement) => void
}

function renderEmoji(
  canvas: HTMLCanvasElement,
  emoji: string,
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

  if (!emoji) return

  // Draw emoji centered
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '32px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", serif'
  ctx.fillText(emoji, size / 2, size / 2)
}

export default function EmojiTab({ onCanvasReady }: EmojiTabProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [emoji, setEmoji] = useState('⭐')
  const [bgColor, setBgColor] = useState('#ffffff')

  function render(e: string, bg: string) {
    const canvas = canvasRef.current
    if (!canvas) return
    renderEmoji(canvas, e, bg)
    onCanvasReady(canvas)
  }

  // Render on mount
  useEffect(() => {
    render(emoji, bgColor)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleEmojiChange(ev: ChangeEvent<HTMLInputElement>) {
    const val = ev.target.value
    // Fix 3: keep only the first grapheme cluster
    const segments = [...new Intl.Segmenter().segment(val)]
    const first = segments[0]?.segment ?? ''
    setEmoji(first)
    render(first, bgColor)
  }

  function handleBgChange(ev: ChangeEvent<HTMLInputElement>) {
    const val = ev.target.value
    setBgColor(val)
    render(emoji, val)
  }

  return (
    <div className="flex flex-col gap-4">
      <canvas ref={canvasRef} width={48} height={48} className="hidden" />

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Emoji or Unicode character
        </label>
        <input
          type="text"
          value={emoji}
          onChange={handleEmojiChange}
          placeholder="e.g. ⭐"
          maxLength={8}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-2xl dark:border-gray-600 dark:bg-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-24 text-center"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="emoji-bg-color" className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Background color
        </label>
        <div className="flex items-center gap-2">
          <input
            id="emoji-bg-color"
            type="color"
            value={bgColor}
            onChange={handleBgChange}
            className="h-9 w-12 cursor-pointer rounded border border-gray-300 p-0.5 dark:border-gray-600"
          />
          <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">{bgColor}</span>
        </div>
      </div>
    </div>
  )
}
