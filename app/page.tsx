'use client'

import { useCallback, useState } from 'react'
import UploadTab from '../components/tabs/UploadTab'
import TextTab from '../components/tabs/TextTab'
import EmojiTab from '../components/tabs/EmojiTab'
import DrawTab from '../components/tabs/DrawTab'
import Preview from '../components/Preview'
import DownloadButton from '../components/DownloadButton'

type Tab = 'upload' | 'text' | 'emoji' | 'draw'

const TABS: { id: Tab; label: string }[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'text', label: 'Text' },
  { id: 'emoji', label: 'Emoji' },
  { id: 'draw', label: 'Draw' },
]

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('upload')
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | null>(null)
  const [canvasVersion, setCanvasVersion] = useState(0)

  function handleTabChange(tab: Tab) {
    if (tab === activeTab) return
    setActiveTab(tab)
    setSourceCanvas(null)
    setCanvasVersion(0)
  }

  function handleReset() {
    setSourceCanvas(null)
    setCanvasVersion(0)
  }

  const onCanvasReady = useCallback((canvas: HTMLCanvasElement) => {
    setSourceCanvas(canvas)
    setCanvasVersion((v) => v + 1)
  }, [])

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-neutral-200 px-6 py-4">
        <div className="mx-auto max-w-5xl flex items-center gap-2">
          <div className="w-5 h-5 bg-neutral-900 rounded-sm flex-shrink-0" aria-hidden="true" />
          <span className="text-base font-semibold text-neutral-900 tracking-tight">
            Favicon Maker
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {/* Hero */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-neutral-900 mb-1">
            Make a favicon in seconds
          </h1>
          <p className="text-sm text-neutral-500">
            Upload an image, type text, pick an emoji, or draw your own.
          </p>
        </div>

        {/* Two-column layout on desktop, stacked on mobile */}
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          {/* Left: Tab panel */}
          <div className="w-full sm:flex-1 rounded-xl border border-neutral-200 bg-white overflow-hidden">
            {/* Tab bar */}
            <div className="flex border-b border-neutral-200">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    className={[
                      'flex-1 px-4 py-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-inset',
                      isActive
                        ? 'font-semibold text-neutral-900 border-b-2 border-neutral-900 -mb-px'
                        : 'font-normal text-neutral-400 hover:text-neutral-600',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {/* Tab content */}
            <div className="p-5">
              {activeTab === 'upload' && <UploadTab onCanvasReady={onCanvasReady} />}
              {activeTab === 'text' && <TextTab onCanvasReady={onCanvasReady} />}
              {activeTab === 'emoji' && <EmojiTab onCanvasReady={onCanvasReady} />}
              {activeTab === 'draw' && <DrawTab onCanvasReady={onCanvasReady} />}
            </div>
          </div>

          {/* Right: Preview + Download */}
          <div className="w-full sm:w-72 flex-shrink-0 rounded-xl border border-neutral-200 bg-white p-5 flex flex-col gap-6">
            <div>
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
                  Preview
                </p>
                {sourceCanvas && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-xs text-neutral-400 hover:text-neutral-600 transition-colors"
                  >
                    Reset
                  </button>
                )}
              </div>
              <Preview sourceCanvas={sourceCanvas} version={canvasVersion} />
            </div>
            <div className="pt-2 border-t border-neutral-100">
              <DownloadButton sourceCanvas={sourceCanvas} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
