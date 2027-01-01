# Roadmap

**The one rule for every version:** every new reconstruction carries its sources in `src/sources.js`, marked as excavated, from ancient texts, debated or an informed guess, so anyone can ask "why does it look this way?" and see the answer.

Version 3 aims to feel much closer to a modern game while staying a web app that runs on a phone. Each step below stands on its own, roughly in the order that pays off most.

## 1. A proper project setup
- **Done:** Move to [Vite](https://vitejs.dev) with three.js installed from npm, so the page builds and reloads instantly while you work.
- Split `src/scene.js` into one file per town (`towns/jerusalem.js`, `towns/capernaum.js` and so on) plus shared building blocks.
- Host it free on GitHub Pages, so anyone can open it by link.
- Make it installable on a phone (a web app manifest and offline caching).

## 2. Real 3D art instead of boxes
- Model the key buildings in [Blender](https://www.blender.org) and load them as glTF files: Herod's Temple, the Royal Stoa, the Antonia, a Galilean house, the Capernaum synagogue.
- Use openly licensed stone, plaster, wood and cloth texture sets ([ambientCG](https://ambientcg.com), [Poly Haven](https://polyhaven.com)) with proper normal and roughness maps.
- Give the people rigged bodies with walk, talk, carry and sit animations, and varied faces, clothing and hair.

## 3. Lighting and rendering
- Try three.js's WebGPU renderer on devices that support it.
- Add cascaded shadows for crisp shade near you and soft shade far away, and baked ambient light in each town.
- Add levels of detail (simpler models in the distance) and instancing for crowds, so a busy Passover crowd still runs smoothly on an iPhone.
- Add time of day: morning light, the evening sacrifice, lamps at night.

## 4. How it plays
- A smoother third-person camera that doesn't pass through walls.
- Doors and interiors: a house with its courtyard, a synagogue, the Court of the Women.
- "Journeys" that follow a story from Scripture step by step, such as Passover week in Jerusalem, Paul at Ephesus, or the siege of Lachish.
- Festival days with crowds, music and the events of that feast.

## 5. Content
- Bring more towns up to Jerusalem's level: Capernaum, Caesarea, Babylon and Ephesus.
- Add openly licensed photos of the artifacts alongside the drawings, with museum links.
- Go deeper on sources: add page references from the excavation reports, and sources for every town, not just the main choices.
- Grow the Go deeper list with Old Testament and New Testament scholars and theologians.
- Add spoken Hebrew, Aramaic and Greek for the place names and key phrases.

## If the web isn't enough
A game engine like Unreal or Unity can go further still: photoreal lighting, dense crowds and film-quality characters. The cost is a large download instead of a link, and much more work per scene. A sensible path is to push the web version as far as step 4 and then decide.
