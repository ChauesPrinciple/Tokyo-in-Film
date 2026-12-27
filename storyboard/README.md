# Manga Storyboard Builder

Tokyo in Film · 1.3.0

The editor is a separate application for `storyboard.tokyoinfilm.com`. The course lesson at `pre-production/storyboard.html` stays on the main site.

Open `dist/index.html` in a modern browser. It runs offline, including the example, editor, exports and animatic. No account, server or external application is required for the downloaded version. Open the file with `#dark` appended to its address to use the dark theme.

## Start a storyboard

The app opens on **Shot Sequences**. Use the magnifier on any of the ten sequences to inspect the framing. Choose the tile or **Use this sequence** to start with empty panels, or choose **Build Your Own** to design a page. **Open example** loads **Last Train**, a seven-second storyboard with four editable shots, a direction mark, a speech balloon and production notes. Its artwork comes from the original AI-generated image in `crossing.webp`.

**Continue** reopens the current board when one is available. **New** returns to the sequence choices. Looking at a layout or the example leaves the previous browser draft intact until you edit the new board or choose **Save Pages**. Save a JSON copy before working on a different project. **Undo** can restore the previous project during the same editing session.

Start **Tutorial** directly from the sequence gallery or the editor. **Drop sample still** uses an empty panel. If every panel already contains work, it creates a practice page you can undo.

1. In **Page Builder**, drag the gutters to change the space each panel gets. Use the reading direction control to reverse the order. **Show layouts** lets you change the current page’s sequence. **Build Your Own** lets you split and angle panels.
2. Drop, paste or upload images. With **Align Image** selected, drag inside a panel to reframe the image. Change zoom, rotation or finish in the panel inspector. On a phone, **Panel tools** jumps to the controls below the page.
3. Choose **Annotate / Direct** to add camera, actor and eyeline marks, balloons or sound effects. Click a movement symbol to place it on the selected panel, or drag it into place. The color key below the page switches layers on and off.
4. Use **Ink pen** to block a shot on an empty panel or over a still. Strokes stay inside the starting panel and scale with it when you drag a gutter. **Eraser** removes part of a stroke. **Clear sketch** removes the selected panel's drawing. Both preserve the still, arrows and lettering. **Undo** restores the last edit.
5. Open **Cut List** to set durations, reorder or skip shots and add action, audio and camera notes. **Animatic** plays the included cuts in that order.

## Bring in a Film Simulator shot

Select a panel in **Page Builder** and choose **Import Film Simulator shot**, or drop a Film Simulator shot JSON onto the panel. Select the matching PNG at the same time to bring in the still. A camera-only import keeps the current artwork. For a Set JSON, choose the approved take. When a monitor preview is available, you can use that small image or supply your own full-size still. **Undo** reverses the entire import.

You can also paste a simulator link containing `#s=` into **Camera reference** and select **Use linked camera settings**. The camera notes can include the location, view, focal length, framing, height or orbit distance, aperture and focus. The panel keeps its current shot size unless the file supplies a recognized size. A focal length alone cannot tell you how much of the subject appears in the shot.

## Frame and time the sequence

**Cut List** and **Animatic** share the **Frame** setting. **Manga panel shape** keeps the original panel edges. Choose **16:9**, **2.39:1** or **4:3** for a rectangular cinema frame. The editor uses the source still and its crop settings, and places marks in the new frame. Review reframing in the Cut List before export. Switching formats leaves the page layout intact.

Press **Space** to play or pause. Drag the scrubber to seek, or select a cut in the strip. Each cut's width reflects its duration. Drag its right edge to retime it, or focus that edge and use the arrow keys for tenths of a second. **Cut click** sounds at each edit during playback. Compare **Wordless** with **With Dialogue** and toggle movement arrows independently. Audio notes are for planning.

## Share or print

| Where | Output |
| --- | --- |
| Page Builder | Download a clean page or a director's board as PNG. **Print pages / Save as PDF** prepares one page per printed sheet. |
| Cut List | Download storyboard PNG sheets, print up to six shots per sheet or export **Shot list CSV** with timing, notes and arrows. Skipped cuts are omitted. |
| Animatic | **Export WebM** creates a silent movie with the selected framing, dialogue and arrow settings. The cut click stays in the editor. |
| Project controls | **Save JSON** creates an editable project with working images, sketches, timing and frame choice. Reopen it with **Load JSON**. |

For a PDF, select the PDF destination in the browser's print dialog. WebM export targets 24 frames per second using WebCodecs. Browsers with only MediaRecorder use real-time capture, so keep the tab visible and expect some timing variation. If export is unavailable, try a recent Chrome or Edge.

## Local storage

The editor keeps one active draft in this browser. IndexedDB stores the board and its image blobs together in a single transaction. A failed write leaves the previous complete draft intact. If a storage warning appears, use **Save JSON** before leaving to retain recent edits. The editor reads older drafts from localStorage and removes a complete legacy copy only after saving it successfully to IndexedDB.

Keep the original stills separately. Imported images may be resized to a 2,400-pixel long edge and large files may be compressed. Use JSON to transfer work between the hosted and offline editions. Private browsing, clearing site data and moving the HTML file can make the browser copy unavailable.

The optional camera reference and reading links only open if selected. Project data stays in the browser unless you export or share it.

## Development

Use Node.js 24 LTS and npm in the `storyboard/` directory.

```sh
npm ci
npm run deploy:check
```

This runs `npm test` and a Wrangler dry run without publishing. Tests check TypeScript, both builds, the public asset list, versioned URLs, headers and the deployment target. Run `npm run build` to produce both builds or `npm run dev` to preview the web version locally.

## Publishing the subdomain

Use the separate Cloudflare Worker `tokyo-film-storyboard` with the project root set to `storyboard/`. The repository root and its `CNAME` belong to the main website. The main site's Python build skips this directory.

After a successful dry run, use `npm run deploy` from this directory with Wrangler authenticated to the Cloudflare account for `tokyoinfilm.com`. This command reruns the checks and publishes only `site/` to the custom domain declared in `wrangler.jsonc`. Keep credentials outside the repository.

The web build serves a small HTML document, hashed JS, CSS and artwork, a JPEG link preview and a favicon. The gallery loads an 800-pixel banner preview. Opening Last Train fetches the original four-panel sheet for editing and export. The standalone offline file in `dist/` still contains everything the editor needs. Do not upload it in place of the web build.

The build combines `headers.txt` with the exact filenames it emits to create `site/_headers`. Unknown paths default to `no-store`. Only hashed assets present in this build get one year of immutable caching. Verify a real file and a missing file after upload. The HTTP redirect is a separate Cloudflare rule scoped to the exact hostname `storyboard.tokyoinfilm.com`. Keep the rest of the zone unchanged.

For a Git-connected Workers build, use the same project root, `npm ci` as the build command and `npm run deploy` as the deploy command. Merging this source alone does not connect the Worker or change DNS. Keep the existing no-Worker route exception for `storyboard.tokyoinfilm.com/*` so the planner’s wildcard route leaves this custom domain alone.

## Browser tests

The browser tests use Playwright and an installed Chrome browser. Run them after building the editor. The production export test also needs `ffprobe` and `ffmpeg` on the command path to inspect and decode the downloaded movies. Those tools are only needed for testing.

```sh
npm install --no-save --package-lock=false playwright
node qa.cjs
node qa.cjs --web
node touch-test.cjs
node layout-test.cjs
node recovery-test.cjs
node simulator-test.cjs
node sketch-test.cjs
node production-test.cjs
```

The first script checks all ten sequences, the example, the tutorial on new and filled pages, custom layouts, template saving, annotations, import, draft recovery, PNG and JSON export, cut timing, playback and touch controls. The `--web` option serves local release files with their security policy and checks that the full-size example loads on demand. The touch test checks the size, hit area and operation of the previews, page controls and history buttons at 320, 360, 390 and 414 pixels. The layout script checks the fonts and gallery at seven widths, captures the editor at five widths and runs the six-step tutorial. All use isolated offline browser contexts.

- `recovery-test.cjs` checks image drafts over 5 MiB, migration, immediate reload, rollback and the storage warning.
- `simulator-test.cjs` checks paired imports, Set previews, camera links and shot sizes. Supply a path to a standalone Film Simulator HTML file as the first argument to also test real simulator exports.
- `sketch-test.cjs` checks clipping, partial erasure, gutter resizing, undo, touch, JSON and rendered output.
- `production-test.cjs` checks framing, print layouts, CSV escaping, skipped cuts, timeline controls and the optional click. It decodes both the WebCodecs movie and the MediaRecorder fallback.

## Source files

The ten monochrome examples in `examples/` were generated with Higgsfield from original text prompts, then cropped and arranged in the editor’s panel geometry. `sequence-preview.tsx` shows each page with its shot order. The web build serves each illustration as a separately cacheable WebP. The offline build embeds them all. The build embeds the Cinzel and Inter fonts with their licenses and both sizes of the Tokyo in Film seigaiha pattern. The pattern and preview illustrations stay outside the exported panels.

The React editor and rendering code live in `app.tsx`. The entry point is `main.tsx`. The icons, theme and responsive styles are in `icons.tsx`, `kit.ts` and `studio.css`. The current project format is `manga-board/2`.
