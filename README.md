# Klio · A Clan Through Time

Learn history by leading a clan through it. Klio is a 3D strategy game in the browser where every action is a question: you guide a people from the ancestors of humans through the Stone Age, the Metal Age and the first river civilisations to the periods of history, and the game schedules everything you learn with FSRS 5 spaced repetition.

This is the **open source build** of [Klio](https://klio.xtrslab.com). It runs entirely in the browser: no accounts, no server, no API keys and no tracking. Progress is saved in `localStorage`.

<p align="center">
  <img src="docs/island.png" width="760" alt="An Egyptian capital in the age of the first civilisation, with houses, fields and the river">
</p>
<p align="center">
  <img src="docs/question.png" width="240" alt="A question in the morning round">
  &nbsp;
  <img src="docs/chronicle.png" width="240" alt="The Chronicle with a logarithmic timeline of human species">
  &nbsp;
  <img src="docs/practice.png" width="240" alt="Practice with daily quests and review modes">
</p>

## How it plays

* **New day** starts a morning round of 8 questions. Your accuracy sets the harvest: `0.5 + 0.75 × accuracy` (plus up to 0.15 for fixed mistakes) multiplied by your daily production.
* **Two resources.** Supplies come from territory, buildings and people. Knowledge comes **only** from correct answers.
* **Every action is a question.** Exploring, claiming land, building, upgrading, excavating finds, events, battles, defence and training warriors all ask you something.
* **Mistakes come back** in the same round with a different question about the same concept, up to three times. A fixed mistake still earns knowledge.
* **Research like in Civilization.** Every building is tied to a concept. Answer it correctly once and the building unlocks.
* **Council of elders.** To enter a new age, the current one must be at least 60% mastered and you must pass a short exam (80% correct). Failing costs nothing, but the elders ask you to fix your mistakes first.
* **13 ages**: Ancestors, Australopithecus, Homo habilis, Homo erectus, Homo heidelbergensis, Neanderthal, Homo sapiens sapiens, Neolithic, Metal Age, Writing and sources, First civilisation, Periods of history and the Tower of Time.
* **A city that grows** from tree nests to a capital with stone walls and the monument of your civilisation (Egypt, Mesopotamia, India or China). Buildings change style with the age and the chosen civilisation.
* **Rival peoples** live on the island. Find them with scouts, compete in knowledge contests, defend your border and win battles where every correct answer counts double.
* **Historically accurate scenes**: no fire before Homo erectus, nests in the treetops for the earliest ancestors, shelters from Homo heidelbergensis, palisades, banners and fields from the Neolithic.

## Ways to learn

| Mode | What it does |
|---|---|
| Morning round | 8 questions per day, due cards first, sets the harvest |
| Review | Cards that FSRS says are due now |
| Fix mistakes | Your weakest concepts first |
| New material | New concepts from the current age |
| Mixed round | 10 questions from every unlocked age |
| Weak topics | Ages with the most mistakes (moving average, 10 day half life) |
| Timeline | Only questions about dates and order |
| Quick challenge | 60 seconds of multiple choice and true or false, with a record |
| Museum of finds | Excavated finds and practice on historical sources |
| Knowledge tree | Every concept as a node coloured by mastery; tap to practise |
| Chronicle | Logarithmic timeline, stature and posture of each species, periods as layers in the ground, rivers of the first civilisations |
| Daily quests | 30 answers, 3 fixed mistakes, 2 concepts mastered, +3 knowledge each |

Even the loading screen reviews a random concept every few seconds.

## Run it

```bash
npm install
npm run dev        # builds and serves on http://localhost:8080
npm run build      # static files in dist/
```

Deploy `dist/` to any static host (Cloudflare Pages, Netlify, GitHub Pages, nginx). There is nothing to configure.

## Use your own material

All study content lives in one file, [`src/data_raw.js`](src/data_raw.js). The game builds its questions, the knowledge tree, the chronicle and the loading screen tips from it, and [`src/gen.js`](src/gen.js) generates 47 extra questions from the species, periods and rivers data. See [docs/CONTENT.md](docs/CONTENT.md) for the format and how concepts connect to ages and buildings.

## Graphics tiers

| Tier | Pixel ratio | MSAA | Shadows | Ambient occlusion | Grass blades | Vegetation | Terrain grid |
|---|---|---|---|---|---|---|---|
| Low | 1 | none | none | none | 0 | 0.45 | 160 |
| Medium | 1.5 | none | 1024 | none | 9,000 | 0.75 | 220 |
| High | 2 | 4× | 2048 | GTAO, 8 samples (desktop) | 26,000 | 1.0 | 300 |
| Ultra | 2 | 4× | 4096 | GTAO, 16 samples | 46,000 | 1.15 | 360 |

**Automatic** picks a tier from the GPU name and drops one step if the game runs below 26 fps in the first five seconds. You can choose a tier in Menu → Graphics.

Rendering: Three.js r170 with an HDRI sky, a continuous height field with eight photoscanned terrain layers in texture arrays, triplanar blending on slopes, cloud shadows in the terrain shader, water with reflections and foam, instanced vegetation with wind, clouds as the fog of war, birds, light dust, fire and smoke particles, GTAO, bloom, tilt shift and per age colour grading.

## Spaced repetition

[`src/srs.js`](src/srs.js) is a compact FSRS 5 implementation (19 default weights, desired retention 0.9, short term stability for same day reviews). A correct answer is rated *good*, a partly correct one *hard*, a wrong one *again*, and a fast correct answer on a card you already know is rated *easy*. Cards move through four levels: new, learning, reinforcing and mastered (two correct in a row and at least one day of stability). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the details.

## What is different from the hosted version

| Hosted version | Open source build |
|---|---|
| Slovenian interface and material | English interface and material |
| Login (Google or email code) and cloud saves | No accounts, progress stays in this browser |
| World leaderboard of all players | Leaderboard of your clan and the rival peoples |
| Shared island for up to four players | Single player (the engine keeps optional hooks, no backend included) |
| Archive with the original flashcard app | Not included |

Server code, deployment scripts and infrastructure identifiers are not part of this repository.

## Project structure

```
src/
  main.js        engine: renderer, camera, light, post-processing, graphics tiers, sound, input, boot
  game.js        rules, state, actions, city, rivals, sessions, interface
  quiz.js        six question types, learning sessions, card selection, storage
  srs.js         FSRS 5, weak topics, profile, ranks
  gen.js         extra questions generated from the material
  chronicle.js   the Chronicle views
  content.js     ages, buildings, city stages, finds, civilisations, version history
  world.js       terrain, water, clouds, vegetation, particles
  models.js      procedural buildings and people
  assets.js      GLB, texture and HDRI loading, triplanar materials
  map.js         island generation
  util.js        random numbers, noise, hex grid helpers
  data_raw.js    the study material (served as data.js)
  index.html     all styles and the loading screen
public/          3D models, textures, HDRI and icons
scripts/         build and a tiny static server
docs/            architecture, content format and screenshots
```

## Credits

* 3D models, textures and the HDRI sky: [Poly Haven](https://polyhaven.com), CC0. See [docs/CREDITS.md](docs/CREDITS.md).
* Water normals from the [three.js](https://threejs.org) examples, MIT.
* Fonts: Cinzel, Forum, Instrument Sans and Geist Mono from Google Fonts (SIL Open Font License).

## License

MIT, see [LICENSE](LICENSE). Made by [Nik Bogataj](https://github.com/nikb12e) · [XTRSlab](https://xtrslab.com).
