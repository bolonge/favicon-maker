'use client'

import { useRef, useState, useEffect, DragEvent, ChangeEvent } from 'react'
import { drawImageToCanvas } from '../../lib/canvasUtils'

interface UploadTabProps {
  onCanvasReady: (canvas: HTMLCanvasElement) => void
}

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']

export default function UploadTab({ onCanvasReady }: UploadTabProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const mountedRef = useRef(true)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  // Fix 2: track mounted state so we don't setState after unmount
  useEffect(() => {
    return () => { mountedRef.current = false }
  }, [])

  function processFile(file: File) {
    setError(null)
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError(`Unsupported file type: ${file.type || 'unknown'}. Please use PNG, JPG, SVG, or WebP.`)
      return
    }
    setFileName(file.name)
    const url = URL.createObjectURL(file)
    const img = new Image()
    let revoked = false
    const revoke = () => { if (!revoked) { revoked = true; URL.revokeObjectURL(url) } }
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas || !mountedRef.current) { revoke(); return }
      drawImageToCanvas(img, canvas, 48)
      onCanvasReady(canvas)
      revoke()
      // Reset input so the same file can be re-selected
      if (inputRef.current) inputRef.current.value = ''
    }
    img.onerror = () => {
      if (mountedRef.current) setError('Failed to load image.')
      revoke()
    }
    img.src = url
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOver(true)
  }

  function handleDragLeave() {
    setDragOver(false)
  }

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  return (
    <div className="flex flex-col gap-4">
      <canvas ref={canvasRef} width={48} height={48} className="hidden" />

      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 transition-colors cursor-pointer
          ${dragOver
            ? 'border-neutral-400 bg-neutral-100 dark:bg-neutral-800'
            : 'border-neutral-200 bg-neutral-50 dark:border-neutral-600 dark:bg-neutral-950'
          }`}
        onClick={() => inputRef.current?.click()}
        tabIndex={0}
        role="button"
        aria-label="Upload image — drag and drop or press Enter to browse"
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click() } }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-10 w-10 text-neutral-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
        </svg>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {dragOver ? 'Drop image here' : 'Drag & drop an image here'}
        </p>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }}
          className="rounded-md bg-neutral-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-neutral-700 transition-colors"
        >
          Browse file
        </button>
        <p className="text-xs text-neutral-400">PNG, JPG, SVG, WebP</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/svg+xml,image/webp"
          className="hidden"
          onChange={handleInputChange}
        />
      </div>

      {fileName && !error && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Loaded: <span className="font-medium">{fileName}</span>
        </p>
      )}

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  )
}
