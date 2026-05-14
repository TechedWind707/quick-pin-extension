# Quick Pin · Chrome Extension

A fast, local-first bookmark launcher for Chromium-based browsers (Manifest V3). Pin pages, URLs, and JavaScript snippets to a searchable popup panel — all data stays on your machine.

Think of it like the bookmark bar but it doesn't take up your precious browser screen space and you can put the most treasured and visited of your bookmarks and snippets you want to run on any page here.

![Extension Demo](screenshot.png)

## Features

- **Pin the current tab** — one click to save the page you're on
- **Pin any URL** — type a title and URL directly in the popup
- **Import browser bookmarks** — browse and import from your existing bookmarks
- **JavaScript snippets** — save and run `javascript:` bookmarklets on the active tab
- **Search** — filter your pins by title or URL in real time
- **Dark mode** — respects your system color scheme
- **Zero external dependencies** — no network requests, no third-party code, no analytics

## Installation

1. Download or clone this repository
2. Open Chrome and navigate to `chrome://extensions`
3. Enable **Developer mode** (toggle in the top-right corner)
4. Click **Load unpacked** and select the `pin bookmark extension` folder
5. Click the extensions toolbar icon to open Quick Pin

## Usage

| Action | How |
|---|---|
| Pin the current page | Click **📌 Pin this page** |
| Pin a different URL | Fill in the **Pin a URL** form and click **📌 Pin URL** |
| Import from browser bookmarks | Click **Import browser bookmarks**, then **+** next to any bookmark |
| Launch a pin | Click a pin's title — URLs open in a new tab, `javascript:` snippets run on the active tab |
| Delete a pin | Click the **🗑** button on any pin |
| Search pins | Type in the **Search pins** field to filter |

## Permissions

The extension requests these browser permissions, all used for transparent user-initiated actions:

| Permission | Why it's needed |
|---|---|
| `activeTab` | Read the current tab's title and URL so you can pin it |
| `bookmarks` | Read browser's bookmark tree when you choose to import bookmarks |
| `scripting` | Run `javascript:` bookmarklet snippets on the active tab when you click them |
| `storage` | Save your pins locally in browser's built-in storage |

No data is ever sent to a server. Everything stays in your browser's local storage.

## Security & Privacy

- **All data is stored locally** in `chrome.storage.local`. Nothing is transmitted over the network.
- **No analytics, no telemetry, no ads.** The extension makes zero HTTP requests.
- **No third-party scripts or CDNs.** Everything shipped is handwritten, first-party code.
- **Script execution is user-initiated only.** `javascript:` snippets run only when you explicitly click a saved pin — the same model as browser bookmarklets.
- **HTTPS is the default.** URLs typed without a protocol are prefixed with `https://`.

## Project Structure

```
├── manifest.json        # Extension manifest (Manifest V3)
├── popup.html           # Popup UI (HTML + inline CSS, dark-mode aware)
├── popup.js             # Extension logic (no framework, vanilla JS)
├── screenshot.png       # Extension screenshot
└── assets/
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    ├── icon64.png
    └── icon128.png
```

## Building from Source

No build step is required. The extension is plain HTML, CSS, and JavaScript. Load the folder as an unpacked extension and it works immediately.

## License

[MIT](LICENSE)