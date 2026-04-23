'use client'

import { useEffect, useRef } from 'react'

interface PreviewProps {
  sourceCanvas: HTMLCanvasElement | null
  version: number
}

const SIZES = [16, 32, 48] as const
type PreviewSize = (typeof SIZES)[number]

function drawToCanvas(
  source: HTMLCanvasElement,
  target: HTMLCanvasElement,
  size: number,
): void {
  target.width = size
  target.height = size
  const ctx = target.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, size, size)
  ctx.drawImage(source, 0, 0, size, size)
}

interface SizePreviewProps {
  size: PreviewSize
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  hasSource: boolean
}

function SizePreview({ size, canvasRef, hasSource }: SizePreviewProps) {
  // Display at 2× pixel density for clarity
  const displaySize = size * 2

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        style={{ width: displaySize, height: displaySize }}
        className="relative flex items-center justify-center rounded border border-neutral-200 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900"
      >
        {hasSource ? (
          <canvas
            ref={canvasRef as React.RefObject<HTMLCanvasElement>}
            width={size}
            height={size}
            style={{
              width: displaySize,
              height: displaySize,
              imageRendering: 'pixelated',
            }}
            className="rounded"
          />
        ) : (
          <div
            style={{ width: displaySize, height: displaySize }}
            className="rounded bg-neutral-100 dark:bg-neutral-800"
          />
        )}
      </div>
      <span className="text-xs text-neutral-500 tabular-nums">
        {size}×{size}
      </span>
    </div>
  )
}

interface BrowserTabPreviewProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  hasSource: boolean
}

function BrowserTabPreview({ canvasRef, hasSource }: BrowserTabPreviewProps) {
  return (
    <div className="w-full">
      <p className="mb-2 text-xs font-medium text-neutral-500 uppercase tracking-wide">
        Browser Tab
      </p>
      {/* Browser chrome mockup */}
      <div className="rounded-lg border border-neutral-200 bg-neutral-100 p-2 dark:border-neutral-700 dark:bg-neutral-800">
        {/* Tab strip */}
        <div className="flex items-end gap-1 mb-2">
          {/* Active tab */}
          <div className="flex items-center gap-1.5 rounded-t-md bg-white dark:bg-neutral-900 px-3 py-1.5 border border-b-0 border-neutral-200 dark:border-neutral-700 min-w-0 max-w-[180px]">
            {/* Favicon in tab (16×16 displayed at 16×16) */}
            <div className="flex-shrink-0 w-4 h-4 flex items-center justify-center">
              {hasSource ? (
                <canvas
                  ref={canvasRef as React.RefObject<HTMLCanvasElement>}
                  width={16}
                  height={16}
                  style={{
                    width: 16,
                    height: 16,
                    imageRendering: 'pixelated',
                  }}
                />
              ) : (
                <div className="w-4 h-4 rounded-sm bg-neutral-200 dark:bg-neutral-700" />
              )}
            </div>
            <span className="text-xs text-neutral-700 dark:text-neutral-300 truncate">
              My Website
            </span>
            {/* Close button */}
            <span className="flex-shrink-0 ml-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 text-xs leading-none">
              ×
            </span>
          </div>
          {/* Inactive tab placeholder */}
          <div className="rounded-t-md px-3 py-1.5 opacity-40">
            <div className="w-12 h-3 rounded bg-neutral-300 dark:bg-neutral-600" />
          </div>
        </div>
        {/* Address bar */}
        <div className="flex items-center gap-2 rounded-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 px-3 py-1.5">
          <div className="w-3 h-3 rounded-full border border-neutral-300 dark:border-neutral-600 flex-shrink-0" />
          <span className="text-xs text-neutral-400 dark:text-neutral-500 select-none">
            mywebsite.com
          </span>
        </div>
      </div>
    </div>
  )
}

export default function Preview({ sourceCanvas, version }: PreviewProps) {
  const ref16 = useRef<HTMLCanvasElement | null>(null)
  const ref32 = useRef<HTMLCanvasElement | null>(null)
  const ref48 = useRef<HTMLCanvasElement | null>(null)
  const tabRef = useRef<HTMLCanvasElement | null>(null)

  const refsMap = useRef<Record<PreviewSize, React.RefObject<HTMLCanvasElement | null>>>({
    16: ref16,
    32: ref32,
    48: ref48,
  })

  useEffect(() => {
    if (!sourceCanvas) return

    for (const size of SIZES) {
      const target = refsMap.current[size].current
      if (target) drawToCanvas(sourceCanvas, target, size)
    }

    const tabTarget = tabRef.current
    if (tabTarget) drawToCanvas(sourceCanvas, tabTarget, 16)
  // version forces re-run when canvas content changes with same DOM reference
  }, [sourceCanvas, version])

  const hasSource = sourceCanvas !== null

  return (
    <div className="flex flex-col gap-6">
      {/* Size previews */}
      <div>
        <p className="mb-3 text-xs font-medium text-neutral-500 uppercase tracking-wide">
          Size Preview
        </p>
        <div className="flex items-end gap-6">
          <SizePreview size={16} canvasRef={ref16} hasSource={hasSource} />
          <SizePreview size={32} canvasRef={ref32} hasSource={hasSource} />
          <SizePreview size={48} canvasRef={ref48} hasSource={hasSource} />
        </div>
      </div>

      {/* Browser tab simulation */}
      <BrowserTabPreview canvasRef={tabRef} hasSource={hasSource} />
    </div>
  )
}
