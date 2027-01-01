# Notes for Claude

- Static site built with Vite: `index.html` loads the module `src/app.js`, which imports `content.js`, `art.js` and `sources.js` first (they set `window.BLE` and `window.BLE_ART`). three.js is pinned to 0.169.0 from npm. `npm install` once, `npm run dev` to work, `npm run build` then `npm run preview` to check the published version.
- Files fetched at run time live in `public/` (`public/data`, `public/audio`) and are requested without the `public/` part, as relative paths (`data/meta.json`), so the site also works from a subfolder.
- `src/app.js` is the map, side panel, search, tours and narration playback. `src/scene.js` builds every street-level town (`STYLES.<name>`) and the people. `src/gfx.js` holds textures, sky, lighting and post-processing. `src/audio.js` is generated music. `src/content.js` holds all text.
- The owner is new to coding: explain changes in plain words, keep the page working on an iPhone, and test phone-sized layouts.
- Reconstructions are informed guesses: keep the on-screen notes that say so, cite Scripture and sources, and mark disputed identifications as disputed.
- Keep the art and music original. Don't copy characters, art or levels from existing games.
- Recorded voices: `public/audio/<fnv32 of "voice|text">.mp3`, listed in `public/audio/index.json`. Changing any narrated or spoken text means re-recording those lines (see README). The narrator voice is `af_heart`; a person's voice comes from `npcVoice()` in `src/scene.js`.
- In `scene.js`, anything built on the Temple platform or other raised ground must sit on something solid: check that new boxes reach the ground or a surface beneath them.
- Every new or changed reconstruction must carry its sources in `src/sources.js`: each visible choice gets a claim, a basis (`dug`, `text`, `debated` or `guess`) and references. Cite only works you have confirmed exist, with a link to the publisher's, museum's, journal's or excavation's own page where you can find one. Never invent a citation, page number or quote. Where scholars disagree, say so and name both views.
- Keep Sources (the evidence) separate from Go deeper (`public/data/resources.json`, the owner's recommended reading). Add to Go deeper only what the owner asks for, or suggest additions for him to approve.
- The owner's favorite popular-level authors are archaeologist Titus Kennedy and Joel Kramer of Expedition Bible. They belong in Go deeper, and in Sources only where their work directly supports a specific point; primary excavation reports stay the main basis.
