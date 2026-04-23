'use client'

import { useState } from 'react'
import { generateIco } from '../lib/toIco'

interface DownloadButtonProps {
  sourceCanvas: HTMLCanvasElement | null
}

export default function DownloadButton({ sourceCanvas }: DownloadButtonProps) {
  const [clicked, setClicked] = useState(false)

  const [error, setError] = useState<string | null>(null)

  function handleDownload() {
    if (!sourceCanvas || clicked) return

    setClicked(true)
    setError(null)

    try {
      const blob = generateIco(sourceCanvas)
      const url = URL.createObjectURL(blob)

      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'favicon.ico'
      anchor.style.display = 'none'
      document.body.appendChild(anchor)
      anchor.click()
      document.body.removeChild(anchor)

      URL.revokeObjectURL(url)
    } catch (err) {
      setError('Failed to generate favicon. Please try again.')
      console.error('generateIco failed:', err)
    } finally {
      setTimeout(() => setClicked(false), 600)
    }
  }

  const disabled = sourceCanvas === null || clicked

  return (
    <>
    <button
      type="button"
      onClick={handleDownload}
      disabled={disabled}
      aria-label="Download favicon.ico"
      className={[
        'inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-all duration-150 select-none',
        disabled
          ? 'cursor-not-allowed bg-neutral-100 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600'
          : clicked
            ? 'scale-95 bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900'
            : 'bg-neutral-900 text-white hover:bg-neutral-700 active:scale-95 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300',
      ].join(' ')}
    >
      {/* Download icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      {clicked ? 'Downloading…' : 'Download .ico'}
    </button>
    {error && (
      <p className="mt-2 text-xs text-red-500">{error}</p>
    )}
    </>
  )
}
