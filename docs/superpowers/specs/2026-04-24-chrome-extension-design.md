# Chrome Extension — Favicon Maker (faviconmaker-ext)

## Context

A Chrome extension version of the favicon maker web app. Users can create favicons via the same 4-tab UI (Upload / Text / Emoji / Draw), download as `.ico`, and also apply the favicon directly to the currently open browser tab in real time.

---

## Decisions

- **Separate project**: `/Users/gubonhong/Documents/dev/faviconmaker-ext/`
- **Stack**: Vite + React + TypeScript + Tailwind CSS
- **Manifest**: V3 (current Chrome standard)
- **Code reuse**: Copy `lib/canvasUtils.ts`, `lib/toIco.ts`, and `components/tabs/*` from the web app

---

## Architecture

```
faviconmaker-ext/
  src/
    popup/
      main.tsx          ← React entry point
      App.tsx           ← Main popup component (tabs + preview + buttons)
    content/
      index.ts          ← Content script injected into every page
    lib/
      canvasUtils.ts    ← Copied from web app
      toIco.ts          ← Copied from web app
    components/
      tabs/
        UploadTab.tsx   ← Copied + adapted (no Next.js deps)
        TextTab.tsx
        EmojiTab.tsx
        DrawTab.tsx
      Preview.tsx       ← Adapted (no Next.js deps)
  manifest.json
  popup.html
  vite.config.ts
  tailwind.config.ts
  tsconfig.json
  package.json
```

---

## Popup UI

- **Size**: 400×560px
- **Layout**: Same as web app — 4 tabs on left, preview on right, stacked vertically due to narrower width
- **Tab bar**: Upload / Text / Emoji / Draw (same components, same logic)
- **Preview panel**: 16×16, 32×32, 48×48 previews + browser tab simulation
- **Buttons** (bottom):
  - `Download .ico` — same as web app
  - `Apply to page` — sends favicon dataURL to content script; shows "✓ Applied!" for 2s on success

---

## Content Script (`src/content/index.ts`)

- Injected into all pages at `document_idle`
- Listens for `{ type: 'APPLY_FAVICON', dataUrl: string }` message
- On message: find existing `<link rel="icon">` or create one, set `href = dataUrl`
- Replies `{ success: true }` on completion

---

## Message Flow

```
Popup clicks "Apply to page"
  → canvas.toDataURL('image/png')
  → chrome.tabs.query({ active: true, currentWindow: true })
  → chrome.tabs.sendMessage(tabId, { type: 'APPLY_FAVICON', dataUrl })
  → Content script receives message
  → Updates <link rel="icon"> href
  → Sends response { success: true }
  → Popup shows "✓ Applied!"
```

---

## Manifest V3 Structure

```json
{
  "manifest_version": 3,
  "name": "Favicon Maker",
  "version": "1.0.0",
  "description": "Create and apply favicons instantly",
  "action": { "default_popup": "popup.html" },
  "content_scripts": [{
    "matches": ["<all_urls>"],
    "js": ["content/index.js"],
    "run_at": "document_idle"
  }],
  "permissions": ["activeTab"],
  "icons": { "48": "icon48.png", "128": "icon128.png" }
}
```

---

## Vite Build Config

Two entry points:
1. `popup/main.tsx` → `popup.html`
2. `content/index.ts` → `content/index.js`

Use `vite-plugin-static-copy` to copy `manifest.json` and icons to `dist/`.

---

## Verification

1. `npm run build` → `dist/` directory generated
2. Chrome → `chrome://extensions` → Load unpacked → select `dist/`
3. Click extension icon → popup opens at 400×560px
4. Create favicon with each tab → preview updates
5. Download → `favicon.ico` saved
6. Apply to page → current tab's favicon changes immediately
