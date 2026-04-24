# Chrome Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Chrome extension that lets users create favicons via a popup UI (Upload/Text/Emoji/Draw) and apply them to the current browser tab in real time.

**Architecture:** Separate Vite + React project at `/Users/gubonhong/Documents/dev/faviconmaker-ext/`. Uses `@crxjs/vite-plugin` for Chrome extension bundling (reads `manifest.json` as entry point, handles popup and content script automatically). Popup contains the full 4-tab UI; a content script injected into all pages receives `APPLY_FAVICON` messages and updates `<link rel="icon">`.

**Tech Stack:** Vite 6, React 19, TypeScript, Tailwind CSS v4, `@crxjs/vite-plugin@beta`, Chrome Manifest V3

---

## File Map

| File | Responsibility |
|------|---------------|
| `manifest.json` | Extension metadata, declares popup + content script + permissions |
| `popup.html` | Popup entry point HTML |
| `src/popup/main.tsx` | React root for popup |
| `src/popup/App.tsx` | Tab state, sourceCanvas state, Apply button logic |
| `src/content/index.ts` | Listens for APPLY_FAVICON message, patches `<link rel="icon">` |
| `src/lib/canvasUtils.ts` | Copied from web app — center-crop draw utility |
| `src/lib/toIco.ts` | Copied from web app — ICO binary generator |
| `src/components/tabs/UploadTab.tsx` | Copied + `'use client'` removed |
| `src/components/tabs/TextTab.tsx` | Copied + `'use client'` removed |
| `src/components/tabs/EmojiTab.tsx` | Copied + `'use client'` removed |
| `src/components/tabs/DrawTab.tsx` | Copied + `'use client'` removed |
| `src/components/Preview.tsx` | Copied + `'use client'` removed |
| `src/components/DownloadButton.tsx` | Copied + `'use client'` removed |
| `src/components/ApplyButton.tsx` | Sends APPLY_FAVICON to content script, shows feedback |
| `vite.config.ts` | Vite config with crxjs plugin |
| `tailwind.config.ts` | Tailwind config |

---

### Task 1: Project Initialization

**Files:**
- Create: `/Users/gubonhong/Documents/dev/faviconmaker-ext/` (entire project)

- [ ] **Step 1: Scaffold Vite + React + TypeScript project**

```bash
cd /Users/gubonhong/Documents/dev
npm create vite@latest faviconmaker-ext -- --template react-ts
cd faviconmaker-ext
```

- [ ] **Step 2: Install dependencies**

```bash
npm install
npm install -D @crxjs/vite-plugin@beta
npm install -D tailwindcss @tailwindcss/vite
```

- [ ] **Step 3: Create `vite.config.ts`**

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { crx } from '@crxjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import manifest from './manifest.json'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    crx({ manifest }),
  ],
})
```

- [ ] **Step 4: Create `src/index.css`** (Tailwind entry)

```css
@import "tailwindcss";
```

- [ ] **Step 5: Remove default Vite boilerplate**

Delete: `src/App.tsx`, `src/App.css`, `src/assets/react.svg`, `public/vite.svg`

Replace `src/main.tsx` with empty placeholder:
```typescript
// will be replaced in Task 6
export {}
```

Replace `index.html` with minimal:
```html
<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8" /><title>Favicon Maker</title></head>
  <body><div id="root"></div></body>
</html>
```

- [ ] **Step 6: Verify TypeScript config**

`tsconfig.json` should already have `"strict": true` and `"jsx": "react-jsx"`. Confirm — no changes needed if so.

- [ ] **Step 7: Commit**

```bash
git init
git add -A
git commit -m "Initialize Vite + React extension project"
```

---

### Task 2: Manifest + Popup HTML + Icons

**Files:**
- Create: `manifest.json`
- Create: `popup.html`
- Create: `icons/icon48.png`, `icons/icon128.png`

- [ ] **Step 1: Create `manifest.json`**

```json
{
  "manifest_version": 3,
  "name": "Favicon Maker",
  "version": "1.0.0",
  "description": "Create and apply favicons instantly",
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["src/content/index.ts"],
      "run_at": "document_idle"
    }
  ],
  "permissions": ["activeTab"],
  "icons": {
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}
```

- [ ] **Step 2: Create `popup.html`**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Favicon Maker</title>
    <style>
      body { margin: 0; width: 400px; min-height: 560px; }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/popup/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 3: Generate placeholder icons**

Create `icons/` directory and generate a simple 48×48 and 128×128 black square PNG using Node.js:

```bash
mkdir -p icons
node -e "
const { createCanvas } = require('canvas');
// If canvas is not available, create minimal PNG manually
const fs = require('fs');

// Minimal 1x1 black PNG, will use CSS to scale
// Actually create a simple script:
const size48 = Buffer.from([
  137,80,78,71,13,10,26,10, // PNG signature
  0,0,0,13,73,72,68,82,     // IHDR chunk length + type
  0,0,0,48,0,0,0,48,        // width=48, height=48
  8,2,0,0,0,                // bit depth=8, color type=2 (RGB), compression, filter, interlace
  220,52,95,137,            // IHDR CRC (will be wrong - use proper tool)
]);
" 2>/dev/null || echo "Will create icons manually"
```

Since programmatic PNG creation is complex without dependencies, create icons using the Canvas API in a small script:

```bash
cat > create-icons.mjs << 'EOF'
import { createCanvas } from 'canvas'
import { writeFileSync } from 'fs'
import { mkdirSync } from 'fs'

mkdirSync('icons', { recursive: true })

for (const size of [48, 128]) {
  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#111111'
  ctx.beginPath()
  ctx.roundRect(size * 0.1, size * 0.1, size * 0.8, size * 0.8, size * 0.15)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = `bold ${size * 0.5}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('F', size / 2, size / 2)
  writeFileSync(`icons/icon${size}.png`, canvas.toBuffer('image/png'))
  console.log(`Created icons/icon${size}.png`)
}
EOF
npm install -D canvas 2>/dev/null && node create-icons.mjs || echo "canvas not available"
```

If `canvas` package fails to install (native dep), create minimal PNGs manually using a small inline base64 approach:

```bash
# Fallback: copy the app's existing favicon.ico as a placeholder icon
# and create minimal PNGs using sharp (already in node_modules from Next.js)
mkdir -p icons
node -e "
const fs = require('fs');
// 1x1 pixel black PNG (smallest valid PNG)
const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
fs.writeFileSync('icons/icon48.png', png1x1);
fs.writeFileSync('icons/icon128.png', png1x1);
console.log('Created placeholder icons');
"
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "Add manifest, popup HTML, and placeholder icons"
```

---

### Task 3: Copy Lib Utilities

**Files:**
- Create: `src/lib/canvasUtils.ts`
- Create: `src/lib/toIco.ts`

Source: `/Users/gubonhong/Documents/dev/faviconmaker/lib/`

- [ ] **Step 1: Copy files**

```bash
mkdir -p src/lib
cp /Users/gubonhong/Documents/dev/faviconmaker/lib/canvasUtils.ts src/lib/
cp /Users/gubonhong/Documents/dev/faviconmaker/lib/toIco.ts src/lib/
```

- [ ] **Step 2: Verify no Next.js imports**

Read both files and confirm there are no `next/` imports. Both files use only browser APIs — no changes needed.

- [ ] **Step 3: Commit**

```bash
git add src/lib/
git commit -m "Copy canvas utilities and ICO generator from web app"
```

---

### Task 4: Copy Tab Components

**Files:**
- Create: `src/components/tabs/UploadTab.tsx`
- Create: `src/components/tabs/TextTab.tsx`
- Create: `src/components/tabs/EmojiTab.tsx`
- Create: `src/components/tabs/DrawTab.tsx`

Source: `/Users/gubonhong/Documents/dev/faviconmaker/components/tabs/`

- [ ] **Step 1: Copy files**

```bash
mkdir -p src/components/tabs
cp /Users/gubonhong/Documents/dev/faviconmaker/components/tabs/UploadTab.tsx src/components/tabs/
cp /Users/gubonhong/Documents/dev/faviconmaker/components/tabs/TextTab.tsx src/components/tabs/
cp /Users/gubonhong/Documents/dev/faviconmaker/components/tabs/EmojiTab.tsx src/components/tabs/
cp /Users/gubonhong/Documents/dev/faviconmaker/components/tabs/DrawTab.tsx src/components/tabs/
```

- [ ] **Step 2: Remove `'use client'` from all 4 files**

In each file, delete the first line `'use client'`. Vite/React doesn't use this directive.

```bash
sed -i '' "s/'use client'$//" src/components/tabs/UploadTab.tsx
sed -i '' "s/'use client'$//" src/components/tabs/TextTab.tsx
sed -i '' "s/'use client'$//" src/components/tabs/EmojiTab.tsx
sed -i '' "s/'use client'$//" src/components/tabs/DrawTab.tsx
```

- [ ] **Step 3: Fix import paths**

The copied files import from `../../lib/canvasUtils`. In Vite this path is fine as-is since we placed the files in the same relative structure. Verify:

```bash
grep "from.*lib/" src/components/tabs/*.tsx
# Expected: ../../lib/canvasUtils in UploadTab.tsx
```

- [ ] **Step 4: Commit**

```bash
git add src/components/
git commit -m "Copy and adapt tab components (remove use client)"
```

---

### Task 5: Copy Preview + DownloadButton

**Files:**
- Create: `src/components/Preview.tsx`
- Create: `src/components/DownloadButton.tsx`

Source: `/Users/gubonhong/Documents/dev/faviconmaker/components/`

- [ ] **Step 1: Copy files**

```bash
cp /Users/gubonhong/Documents/dev/faviconmaker/components/Preview.tsx src/components/
cp /Users/gubonhong/Documents/dev/faviconmaker/components/DownloadButton.tsx src/components/
```

- [ ] **Step 2: Remove `'use client'` and fix imports**

```bash
sed -i '' "s/'use client'$//" src/components/Preview.tsx
sed -i '' "s/'use client'$//" src/components/DownloadButton.tsx
```

Fix the import path in DownloadButton.tsx — it imports from `'../lib/toIco'`. Since both files are now in `src/components/`, the path should be `'../lib/toIco'`. Check:

```bash
grep "from.*toIco" src/components/DownloadButton.tsx
# Should show: from '../lib/toIco'
```

If it shows `'../../lib/toIco'`, fix it:
```bash
sed -i '' "s|from '../../lib/toIco'|from '../lib/toIco'|" src/components/DownloadButton.tsx
```

- [ ] **Step 3: Commit**

```bash
git add src/components/Preview.tsx src/components/DownloadButton.tsx
git commit -m "Copy Preview and DownloadButton components"
```

---

### Task 6: Content Script

**Files:**
- Create: `src/content/index.ts`

- [ ] **Step 1: Create `src/content/index.ts`**

```typescript
chrome.runtime.onMessage.addListener(
  (message: { type: string; dataUrl: string }, _sender, sendResponse) => {
    if (message.type !== 'APPLY_FAVICON') return

    try {
      // Find existing favicon link or create one
      let link = document.querySelector<HTMLLinkElement>(
        "link[rel~='icon']"
      )
      if (!link) {
        link = document.createElement('link')
        link.rel = 'icon'
        document.head.appendChild(link)
      }
      link.type = 'image/png'
      link.href = message.dataUrl
      sendResponse({ success: true })
    } catch (err) {
      sendResponse({ success: false, error: String(err) })
    }

    return true // keep message channel open for async sendResponse
  }
)
```

- [ ] **Step 2: Commit**

```bash
git add src/content/
git commit -m "Add content script for apply-favicon message handler"
```

---

### Task 7: ApplyButton Component

**Files:**
- Create: `src/components/ApplyButton.tsx`

- [ ] **Step 1: Create `src/components/ApplyButton.tsx`**

```typescript
import { useState } from 'react'

interface ApplyButtonProps {
  sourceCanvas: HTMLCanvasElement | null
}

export default function ApplyButton({ sourceCanvas }: ApplyButtonProps) {
  const [status, setStatus] = useState<'idle' | 'applying' | 'done' | 'error'>('idle')

  async function handleApply() {
    if (!sourceCanvas || status === 'applying') return

    setStatus('applying')
    const dataUrl = sourceCanvas.toDataURL('image/png')

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!tab.id) throw new Error('No active tab')

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: 'APPLY_FAVICON',
        dataUrl,
      }) as { success: boolean; error?: string }

      setStatus(response.success ? 'done' : 'error')
    } catch {
      setStatus('error')
    } finally {
      setTimeout(() => setStatus('idle'), 2000)
    }
  }

  const disabled = sourceCanvas === null || status === 'applying'

  const label =
    status === 'applying' ? 'Applying…'
    : status === 'done' ? '✓ Applied!'
    : status === 'error' ? '✗ Failed'
    : 'Apply to page'

  return (
    <button
      type="button"
      onClick={handleApply}
      disabled={disabled}
      className={[
        'inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-all duration-150 select-none',
        disabled
          ? 'cursor-not-allowed bg-neutral-100 text-neutral-400'
          : status === 'done'
            ? 'bg-green-600 text-white'
            : status === 'error'
              ? 'bg-red-600 text-white'
              : 'bg-neutral-700 text-white hover:bg-neutral-500 active:scale-95',
      ].join(' ')}
    >
      {label}
    </button>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/ApplyButton.tsx
git commit -m "Add ApplyButton component for applying favicon to current tab"
```

---

### Task 8: Popup App + Entry Point

**Files:**
- Create: `src/popup/App.tsx`
- Create: `src/popup/main.tsx`

- [ ] **Step 1: Create `src/popup/App.tsx`**

```typescript
import { useCallback, useState } from 'react'
import UploadTab from '../components/tabs/UploadTab'
import TextTab from '../components/tabs/TextTab'
import EmojiTab from '../components/tabs/EmojiTab'
import DrawTab from '../components/tabs/DrawTab'
import Preview from '../components/Preview'
import DownloadButton from '../components/DownloadButton'
import ApplyButton from '../components/ApplyButton'
import '../index.css'

type Tab = 'upload' | 'text' | 'emoji' | 'draw'

const TABS: { id: Tab; label: string }[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'text', label: 'Text' },
  { id: 'emoji', label: 'Emoji' },
  { id: 'draw', label: 'Draw' },
]

export default function App() {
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
    <div className="flex flex-col bg-white" style={{ width: 400, minHeight: 560 }}>
      {/* Header */}
      <header className="border-b border-neutral-200 px-4 py-3 flex items-center gap-2">
        <div className="w-5 h-5 bg-neutral-900 rounded-sm flex-shrink-0" />
        <span className="text-sm font-semibold text-neutral-900 tracking-tight">Favicon Maker</span>
      </header>

      <div className="flex flex-1 gap-3 p-3">
        {/* Left: tabs */}
        <div className="flex-1 min-w-0 rounded-xl border border-neutral-200 overflow-hidden flex flex-col">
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
                    'flex-1 px-2 py-2.5 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-inset',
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

          {/* Tab content — overflow-auto handles DrawTab's 240px canvas */}
          <div className="p-3 flex-1 overflow-auto">
            {activeTab === 'upload' && <UploadTab onCanvasReady={onCanvasReady} />}
            {activeTab === 'text' && <TextTab onCanvasReady={onCanvasReady} />}
            {activeTab === 'emoji' && <EmojiTab onCanvasReady={onCanvasReady} />}
            {activeTab === 'draw' && <DrawTab onCanvasReady={onCanvasReady} />}
          </div>
        </div>

        {/* Right: preview + actions */}
        <div className="w-44 flex-shrink-0 flex flex-col gap-3">
          <div className="rounded-xl border border-neutral-200 p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">Preview</p>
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

          {/* Action buttons */}
          <div className="flex flex-col gap-2">
            <DownloadButton sourceCanvas={sourceCanvas} />
            <ApplyButton sourceCanvas={sourceCanvas} />
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create `src/popup/main.tsx`**

```typescript
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

- [ ] **Step 3: Commit**

```bash
git add src/popup/
git commit -m "Add popup App and entry point"
```

---

### Task 9: Build + Load in Chrome

**Files:** No new files — verification only.

- [ ] **Step 1: Run build**

```bash
npm run build
```

Expected: `dist/` directory is created with no TypeScript errors.
If errors appear, fix them before proceeding.

- [ ] **Step 2: Verify dist structure**

```bash
ls dist/
```

Expected output includes:
```
manifest.json
popup.html
icons/
assets/
src/content/index.js   (or similar path)
```

- [ ] **Step 3: Load extension in Chrome**

1. Open Chrome → `chrome://extensions`
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select the `dist/` directory

Expected: Extension appears in the list without errors.

- [ ] **Step 4: Test popup**

1. Click the extension icon in the Chrome toolbar
2. Verify popup opens at ~400px wide
3. Verify all 4 tabs are visible

- [ ] **Step 5: Test each tab**

- **Upload tab**: Drag an image → preview updates
- **Text tab**: Type letters → preview updates
- **Emoji tab**: Type an emoji → preview updates
- **Draw tab**: Draw pixels → preview updates on mouseup

- [ ] **Step 6: Test Download**

Click "Download .ico" → `favicon.ico` file downloads

- [ ] **Step 7: Test Apply to page**

1. Open any webpage (e.g. `https://example.com`)
2. Open the popup, create a favicon
3. Click "Apply to page"
4. Expected: The browser tab's favicon changes immediately, button shows "✓ Applied!"

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "Extension builds and loads in Chrome"
```

---

## Verification Checklist

- [ ] `npm run build` produces `dist/` with no errors
- [ ] Extension loads in Chrome without errors
- [ ] Popup opens at correct size (≈400px wide)
- [ ] All 4 tabs work (Upload, Text, Emoji, Draw)
- [ ] Download produces a valid `.ico` file
- [ ] "Apply to page" changes the favicon on the current tab
- [ ] Reset button clears the preview
