# Wandering the Word

A 3D map of the lands of the Bible that runs in a web browser, on a phone or a computer.

- **Start page:** pick a period, from the patriarchs to the early church.
- **The map:** real terrain of the Holy Land and the wider Bible world that you can drag, turn and zoom. Each period has its own stops, routes and regions.
- **The side panel:** for each place there's what happened there, how it fits into Scripture (with links), the place name in the original languages, artifacts found there, and a box for asking questions.
- **Street level:** "See it in 3D" or "Walk the streets" opens a reconstructed town. You can fly over it or walk through it as a character and talk to the people there. Herod's Temple Mount in Jerusalem has the most detail.
- **Guided tours:** on the map and inside the towns, read aloud by a recorded narrator, with original background music for each culture.

Everything you see is a reconstruction: it follows excavations and ancient descriptions, but the layout of the people and many details are informed guesses.

## Running it

The project uses [Vite](https://vite.dev), a free tool that shows your edits in the browser as you save them and packages the site for publishing.

**Once per computer:** install [Node.js](https://nodejs.org) (the LTS version), then run this from the project folder. It downloads Vite and the 3D engine, [three.js](https://threejs.org) 0.169, into a `node_modules` folder.

```
npm install
```

**Each time you want to work on it:**

```
npm run dev
```

Then open http://localhost:5173 in Chrome, Safari or Edge. Press Ctrl+C in the terminal to stop it. To try it on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the "Network" address it prints.

**To make the version for publishing:** `npm run build` puts the finished site in `dist/`, and `npm run preview` lets you check it at http://localhost:4173. Don't edit `dist/`; it's remade on every build.

Opening `index.html` by double-clicking it won't work.

## Putting it online

The site's address is https://jcmiller1020.github.io/Bible-Lands-Explorer/. Every change to the `main` branch rebuilds and publishes it by itself, usually within a few minutes; the **Actions** tab on GitHub shows the progress. The steps are in `.github/workflows/pages.yml`. In the repository's **Settings → Pages**, **Source** must be set to **GitHub Actions**.

The **Ask** box sends questions to Claude when the page runs as a Claude artifact. Anywhere else it answers from the notes built into the page.

## How it's organized

```
index.html        the page: layout and styles; it starts src/app.js
src/
  app.js          the map: terrain, markers, side panel, search, tours, narration playback
  scene.js        the street-level towns: every town style, the people, walking and flying
  people.js       builds and moves the people
  animals.js      donkeys, horses, sheep, goats, and the colt you can ride
  sound.js        keeps sound working on phones and tablets
  trades.js       ordinary people at work: market stalls, potters, bakers, weavers and more
  trade-list.js   which work each town has, and what the people say
  trade-spots.js  where they stand (written by tools/trades.mjs)
  egypt.js        four places in Egypt: Memphis, Goshen, Rameses and Pithom
  judges.js       places of the judges and young David: Jezreel Valley, Shiloh, Bethlehem, Gibeah, Elah, Gath, En-gedi
  kings.js        places of David and Solomon: Gilboa, Hebron, Jerusalem, Gezer, Hazor, Tyre, Ezion-geber
  paul.js         great cities of Paul: Ephesus, Corinth, Athens, Rome
  east.js         Ur, Harran, Nineveh, Babylon and Susa
  divided.js      places of the divided kingdom, from Samaria to Arad
  canaan.js       places in Canaan and the wilderness, from Abraham to Joshua
  gospel.js       places of the Gospels, with Gaza and Patmos
  bethlehem.js    Bethlehem on the night Jesus was born
  places.js       helpers shared by those four files
  kit.js          building pieces shared by judges.js and kings.js
  classic.js      Greek and Roman pieces (temples, theaters, statues) used by paul.js, cities.js and rome.js
  cities.js       the other New Testament cities, each with its own plan: Caesarea, Samaria, Antioch, Philippi and more
  rome.js         the Roman presence in Jerusalem and the villages: soldiers, tax tables, aqueduct, milestones
  jesus.js        where Jesus and the disciples stand, and the Gospel words they speak
  garden.js       Gethsemane at night
  golgotha.js     Golgotha, outside the city wall
  sea.js          the crossing of the sea
  crowd.js        large crowds of people and animals, drawn cheaply
  pentecost.js    the Pentecost scene in Jerusalem
  epics.js        the David and Goliath and Exodus scenes
  detail.js       loads sharper squares of the map when you zoom in
  quality.js      decides how sharply towns are drawn (Auto, Sharper, Smoother)
  gfx.js          the look of the towns: stone and plaster textures, sky, light, shadows
  audio.js        the background music, made in the browser as it plays
  content.js      all the text: periods, stops, places, languages, artifacts
  sources.js      the evidence behind each reconstruction (shown under Sources)
  place-sources.js  the same, for the places in east.js, divided.js, canaan.js and gospel.js
  art.js          drawings of the artifacts
public/           files used exactly as they are
  data/           terrain heights and colors for the two maps, and resources.json (the Go deeper reading list)
  audio/          recorded narration and people's lines (one mp3 per line, listed in index.json)
tools/            scripts used to make the terrain and the recordings
package.json      the project's commands and the packages it needs
vite.config.js    settings for Vite
```

### Where to change things

- **Text, places, periods or artifacts:** `src/content.js`. Every stop has a `scene` that names which town style it opens.
- **Artifact photos:** saved in `public/photos/`, with a `photo` entry on the artifact in `src/content.js`. Use only photos whose license allows it, always fill in the photographer, license and link, and say if the photo shows a replica. Artifacts without a photo show just the drawing.
- **A town:** `src/scene.js`. Look for `STYLES.jerusalem`, `STYLES.galilee` and so on. Each style builds its buildings, people and points of interest.
- **Jerusalem's temple life:** `src/temple.js`. **The cross and garden tomb:** `src/calvary.js`. **The short scenes:** `src/cutscenes.js`.
- **The Places menu and the markers you can click:** `src/explore.js`.
- **The council in Jerusalem and Paul at the Areopagus** (scenes from Acts 15 and 17): `src/acts.js`.
- **The writing game** (Hebrew and Greek): letter shapes and the judge are in `src/glyphs.js`, the words and the game in `src/writing.js`.
- **The verse game**: one passage for each place in `src/verses.js`, the game in `src/recite.js`. After changing a passage, run `tools/towns.mjs` and `tools/check-words.mjs`, and record it.
- **People at work**: change a town's list or a line in `src/trade-list.js`, run `node --import ./tools/three-addons.mjs tools/trades.mjs` to find places for them, then list and record the new lines.
- **The stands** for both games: `src/stands.js` (`WRITE` lists the towns with a Hebrew or Greek stand). **Levels**: `src/skills.js`.
- **Profile** (character, levels, goals, collection) and the clothes: `src/wardrobe.js`.
- **Goals and collection** (goals, rewards, the golden book and P52): `src/journey.js`. Progress is kept in the visitor's own browser. The goals are the `GOALS` list; what can be worn is `SLOTS`.
- **The short film that opens each town**: the words are in `src/intros.js`, and `src/intro.js` finds the camera views and plays it. Visitors can turn these films off at the bottom of the Places menu in a town.
- **The 21 scrolls of John in Jerusalem**: the readings are in `src/scrolls.js`, the stands in `src/hunt.js`.
- **Your traveler and colt**: drawn in `src/hero.js`; the dressing room is `src/wardrobe.js`.
- **Explore the evidence at the empty tomb** (the Shroud of Turin and the case for the resurrection): `src/evidence.js`.
- **Walking speed:** the Walk, Run and Ride a colt buttons (or keys 1, 2, 3) are `setPace` in `src/scene.js`.
- **The look (textures, lighting, sky):** `src/gfx.js`.
- **Music:** `src/audio.js`.

## Sources and Go deeper

These are two different things, and they're kept apart on purpose.

- **Sources** (`src/sources.js`) is the evidence behind each reconstruction: excavation reports, archaeologists, scholarly books and ancient writers. Each choice in a town is marked as found by excavation, from ancient texts, debated, or an informed guess, and numbered references follow it. Only works that have been checked to exist are cited.
- **Go deeper** (`public/data/resources.json`) is your own recommended reading and viewing list. It appears under the Go deeper tab, on each artifact, and in each town's "Why it looks this way" panel.

### Adding to the Go deeper list

Open `public/data/resources.json`, copy one of the items, and change its fields:

```json
{
  "id": "a-short-unique-name",
  "category": "archaeology",
  "author": "Author Name",
  "title": "Book or Video Title",
  "publisher": "Publisher",
  "year": 2024,
  "kind": "book",
  "url": "https://the-publishers-or-authors-page",
  "about": "One sentence on what it covers.",
  "tags": ["all"]
}
```

- `category` is one of the ids in `categories` at the top of the file: `archaeology`, `ot`, `nt` or `theology`. You can add new categories there.
- `tags` says where it shows: `all` for everywhere, a period (`patriarchs`, `exodus`, `monarchy`, `kingdoms`, `jesus`, `church`), a place id from `src/content.js` (like `jerusalem` or `capernaum`), a town style (like `galilee`) or an artifact id.
- Keep the commas between items, and check the file still opens in a JSON checker if the list stops showing.

## The voices

The narrator and the people were recorded ahead of time with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), an open-source voice model. The narrator's voice is `af_heart`. Each clip is named with a hash of its voice and its exact text. When the page can't find a clip, it falls back to the device's own voice.

If you change any narrated text, tour text or a person's line, that line needs recording again:

1. Install the tools: `pip install kokoro-onnx soundfile` and `npm install`. You also need `ffmpeg`.
2. Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx releases into a `models/` folder.
3. List the lines: `node tools/stops.mjs` and `node --import ./tools/three-addons.mjs tools/towns.mjs`.
4. Record them: `python3 tools/render.py tools/stops.json`, then the same with `tools/towns.json`. Only missing clips are recorded. Everyone speaks plain American English; a few voices are blends of two, to keep them apart.

The words of Jesus and the people around him (`src/jesus.js`) are quoted from the Christian Standard Bible and never reworded; `tools/check-words.mjs` compares them with the Bible text. It also checks every quotation by a Bible person in the other towns. The publisher ([CSB permissions](https://csbible.com/permissions/)) allows up to 1,000 verses to be quoted without writing to them, as long as they are not a whole book of the Bible or more than half of the work, and the notice below is shown. This site quotes about 480 verses. A product for sale needs written permission.

> Scripture quotations marked CSB have been taken from the Christian Standard Bible®, Copyright © 2017 by Holman Bible Publishers. Used by permission. Christian Standard Bible® and CSB® are federally registered trademarks of Holman Bible Publishers.

The notice is on the start screen and under "Why it looks this way". The Pharisees and Sadducees in the Temple courts are the exception: their lines are written for this page from what the New Testament and Josephus say they taught, and each line shows its source.
5. Rebuild the clip list: `python3 -c "import os,json; json.dump(sorted(f[:-4] for f in os.listdir('public/audio') if f.endswith('.mp3')), open('public/audio/index.json','w'))"`

### Remaking the terrain

`python3 tools/fetch_tiles.py tiles/` downloads the elevation tiles, and `python3 tools/terrain.py tiles/ public/data/` turns them into the height and color files in `public/data/`. It needs `pip install numpy scipy pillow`. You only need this to change the map area or its look. To change how sharp the map is, add a detail number to the second command: 2 is the current map, 1 is the original, coarser one. The sharper squares you see when zoomed in (`public/data/detail/`) come from `tools/detail.py`; the two commands are at the top of that file. Higher detail means a bigger download and more work for a phone.

## Credits

- Terrain heights come from the public AWS Terrain Tiles dataset (Mapzen/Terrarium encoding).
- The music and artifact drawings are original. Nobody knows exactly how ancient music sounded.
- Scripture links go to BibleGateway (ESV).
