# YouTube Video Downloader

Firefox extension for downloading YouTube videos as MP4 or MKV and converting audio to MP3. Built with Extension.js, TypeScript, and React. Media processing runs locally with LibAV/WASM.

## Features

- Download from watch pages and Shorts, or use the extension popup.
- Choose video quality and MP3 bitrate (128 or 256 kb/s).
- Quick downloads with saved format preferences.
- Custom filenames, download subfolders, progress, and cancellation.
- Polish and English interface with light and dark themes.

Available formats depend on the video. Some SABR sessions can be rejected by YouTube.

## Development

Requires Node.js 24+, npm 11, and Firefox.

```sh
npm ci
npm run dev:firefox
```

Refresh open YouTube tabs after reloading the extension.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run check` | Typecheck, lint, test, and build |
| `npm run build:firefox` | Build to `dist/firefox` |
| `npm run preview:firefox` | Run the production build |
| `npm run package` | Create an unsigned Firefox ZIP in `dist/` |

To load a build manually, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.

## Source

- `src/domain/` and `src/application/` contain models, rules, and download orchestration.
- `src/infrastructure/` contains browser, YouTube, storage, and media adapters.
- `src/content/` integrates with YouTube.
- `src/background/` and `src/workers/` run download jobs.
- `src/popup/`, `src/options/`, and `src/progress/` contain the interface.

LibAV runtime assets and licenses are in `vendor/libav/`. Builds prepare them automatically.
