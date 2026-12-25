# Manga Storyboard Builder

Tokyo in Film · 1.0.1

The editor is a separate application for `storyboard.tokyoinfilm.com`. The course lesson at `pre-production/storyboard.html` stays on the main site.

Open `dist/index.html` in a modern browser. It runs offline, including the example, editor, exports and animatic. No account, server or external application is required for the downloaded version. Open the file with `#dark` appended to its address to use the dark theme.

## Start a storyboard

The first visit opens **Last Train**, a seven-second example with four editable shots, a direction mark, a speech balloon and production notes. It uses original AI-generated artwork in `crossing.webp`. **New** starts an empty project. **Example** reopens a fresh copy. Both replace the active project, so save a JSON copy first. Undo restores the previous project during the same editing session.

1. Under **Page Builder**, open **Show layouts** for ten shot sequences, or choose **Build Your Own** to split and angle panels. Drag gutters to change the space each panel gets. Use the reading direction control to reverse the order.
2. Drop, paste or upload images. With **Align Image** selected, drag inside a panel to reframe the image. Change zoom, rotation or finish in the panel inspector. On a phone, **Panel tools** jumps to the controls below the page.
3. Choose **Annotate / Direct** to add camera, actor and eyeline marks, ink, balloons or sound effects. Click a movement symbol to place it on the selected panel, or drag it into place. The color key below the page switches layers on and off.
4. Open **Cut List** to change durations, reorder or skip shots and add action, audio and camera notes. **Animatic** plays those cuts. Press Space to play or pause. Compare wordless and lettered playback. Audio notes are for planning. The preview is silent.
5. The export controls below the image tools save a clean page or a director's board as PNG. The cut list exports a full storyboard sheet. **Save JSON** creates an editable project with the artwork embedded. Reopen with **Load JSON**.

## Local storage

The editor keeps one active draft in the current browser. If storage is limited, it can save smaller copies or only the layout and notes. Keep the original stills separately. Imported images may be resized to a 2,400-pixel long edge and large files may be compressed. A JSON file preserves the editor's working images. Use JSON to transfer work between the hosted and offline editions. Private browsing, clearing site data, and moving the HTML file can make the browser copy unavailable.

The optional camera reference and reading links only open if selected. Project data stays in the browser unless you export or share it.

## Development

Use Node.js 24 LTS and npm in the `storyboard/` directory.

```sh
npm ci
npm run deploy:check
```

This runs `npm test` and a Wrangler dry run without publishing. Tests check TypeScript, build the editor, parse the bundled script, check for external runtime dependencies and verify the deployment target. Run `npm run build` to produce the offline file or `npm run dev` to preview it locally.

## Publishing the subdomain

Use the separate Cloudflare Worker `tokyo-film-storyboard` with the project root set to `storyboard/`. The repository root and its `CNAME` belong to the main website. The main site's Python build skips this directory.

After a successful dry run, use `npm run deploy` from this directory with Wrangler authenticated to the Cloudflare account for `tokyoinfilm.com`. This command reruns the checks and publishes to the custom domain declared in `wrangler.jsonc`. Only `dist/index.html` is served by the Worker. Keep credentials outside the repository.

For a Git-connected Workers build, use the same project root, `npm ci` as the build command and `npm run deploy` as the deploy command. Merging this source alone does not connect the Worker or change DNS.

## Browser tests

Optional browser tests use Playwright and an installed Chrome browser. Install Playwright locally without saving it to the project first.

```sh
npm install --no-save --package-lock=false playwright
node qa.cjs
node layout-test.cjs
```

The first script exercises the sample, custom layouts, template saving, annotations, import, restore, PNG and JSON export, cut timing, playback and touch controls. The second writes local review screenshots at five viewport sizes and runs the six-step tutorial. Both use isolated offline browser contexts.

The React editor and rendering code live in `app.tsx`. The entry point is `main.tsx`. The icons, theme and responsive styles are in `icons.tsx`, `kit.ts` and `studio.css`. The current project format is `manga-board/2`.
