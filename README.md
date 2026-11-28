# Klio · A Clan Through Time

Learn history by leading a clan through it. Klio is a 3D strategy game in the browser: you guide a clan from the ancestors of humans through the Stone Age, the Metal Age and the first river civilisations to the periods of history. Knowledge is the fuel of the game, you only earn it by learning, and everything you learn is scheduled with FSRS 5 spaced repetition.

This is the **open source edition** of [Klio](https://klio.xtrslab.com/en/). It runs entirely in the browser: no accounts, no server and no tracking. Progress is saved in `localStorage`. Optional AI practice tasks use **your own key** from OpenRouter, Anthropic or OpenAI, sent directly from your browser to the provider you choose.

<p align="center">
  <img src="docs/island.jpg" width="760" alt="An Egyptian capital in the age of the first civilisation, with a pyramid, flat roofed houses, fields and people at work">
</p>
<p align="center">
  <img src="docs/question.png" width="240" alt="A question in today's practice">
  &nbsp;
  <img src="docs/practice.png" width="240" alt="The island at the start, with the daily practice card">
  &nbsp;
  <img src="docs/chronicle.png" width="240" alt="The Chronicle with a logarithmic timeline and the stature of human species">
</p>

## How it plays

* **Daily practice opens new ages.** Every day you do one round of 12 tasks from the current age's material and your reviews. A day counts when you answer all of them and at least half are correct. After two practice days (three from the Homo erectus age on) your clan enters the next age on its own: the town, the buildings and the people change and the chronicle of the new age opens.
* **Streaks and shields.** Every completed day gives +2 knowledge and every consecutive day another +1 (up to +7). Every 7 days in a row earn a shield (up to 2) that covers one missed day.
* **Knowledge is the fuel.** Buildings, upgrades, new towns, growth, the army and the council of elders cost knowledge. You earn it only by learning: daily practice, free practice, challenges, research and expeditions. Questions never interrupt the game.
* **Harvest follows learning.** A new day harvests 60% of your daily supplies; every correct answer that day adds 3%, up to 120% at 20 correct answers. A day with at least 15 answers and 90% correct starts a golden age (3 days of +25% supplies and knowledge).
* **Forgetting has a cost.** When a building's concept is due for review, the building works at half power until you review it.
* **Towns.** From the Homo habilis age you can found towns on any explored land tile that is far enough from other towns, and grow every town through five levels (hamlet, village, market town, town, city). Towns get houses in rows along streets, a square with a well and stalls, gardens, fields and walls that follow the age and your civilisation (Egypt, Mesopotamia, India or China).
* **Rival peoples** live on the island. Find them with scouts, compete in knowledge contests, defend your border and win battles where every correct answer counts double.
* **13 ages**: Ancestors, Australopithecus, Homo habilis, Homo erectus, Homo heidelbergensis, Neanderthal, Homo sapiens sapiens, Neolithic, Metal Age, Writing and sources, First civilisation, Periods of history and the Tower of Time.
* **Historically accurate scenes**: no fire before Homo erectus, nests in the treetops for the earliest ancestors, shelters from Homo heidelbergensis, palisades, banners and fields from the Neolithic.

Open the page with `?mock=8` to play on the large continent with four rivers next to 7 simulated clans that live in different ages. They run entirely in your browser.

## Ways to learn

| Mode | What it does |
|---|---|
| Daily practice | 12 tasks a day from the current age and your reviews; days add up to the next age |
| Practice | Review, fix mistakes, new material, mixed round and weak topics |
| Daily challenge | 12 questions of all types and 3 lives, up to 6 knowledge |
| Memory | Find pairs of concepts; every pair counts as a review |
| Quick challenge | 60 seconds of quick questions, with a record |
| Expeditions | 12 dig sites on the large world, one for each age, 3 questions each |
| Museum of finds | Excavated finds and practice on historical sources |
| Knowledge tree | Every concept as a node coloured by mastery; tap to practise |
| Chronicle | Logarithmic timeline, stature and posture of each species, periods as layers in the ground, rivers of the first civilisations |

There are nine task types: multiple choice, true or false, typed answer or year, ordering, matching, sorting into groups, complete the sentence, spot the odd one out and timeline placement. Mistakes come back in the same round with a different question until you fix them. Even the loading screen reviews a random concept every few seconds.

## AI practice tasks (optional, your own key)

Menu → **AI tasks** lets you pick a provider, paste your key and choose a model:

| Provider | Default model | Key |
|---|---|---|
| OpenRouter | `anthropic/claude-haiku-5.5` | [openrouter.ai/keys](https://openrouter.ai/keys) |
| Anthropic | `claude-haiku-5-5` | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| OpenAI | `gpt-4.1-mini` | [platform.openai.com](https://platform.openai.com/api-keys) |

The model name is editable. **Test** sends one tiny request, **Save** keeps the key in this browser only (`localStorage` key `klio:ai`), **Remove key** deletes it. Klio then asks the model for new tasks from the notes on the cards you are learning (multiple choice, true or false, short answer and ordering, each with an explanation), using only facts from the notes. New tasks are cached on your device and mixed into all practice. Klio sends at most 40 small requests a day. Requests go straight from your browser to the provider; there is no Klio server in between. See [`src/ai.js`](src/ai.js).

## Run it

```bash
npm install
npm run dev        # builds and serves on http://localhost:8080
npm run build      # static files in dist/
```

Deploy `dist/` to any static host (Cloudflare Pages, Netlify, GitHub Pages, nginx). There is nothing to configure.

## Use your own material

All study content lives in one file, [`src/data_raw.js`](src/data_raw.js). The game builds its questions, the knowledge tree, the chronicle and the loading screen tips from it, and [`src/gen.js`](src/gen.js) generates extra questions from the species, periods and rivers data. See [docs/CONTENT.md](docs/CONTENT.md) for the format and how concepts connect to ages and buildings.

## Graphics

| Tier | Pixel ratio | MSAA | Shadow map | Ray tracing (height field steps, contact steps, GI rays) | GPU grass tufts | Water reflections |
|---|---|---|---|---|---|---|
| Low | 1 | none | none | off | none | no |
| Medium | 1.5 | none | 1024 | 10, 8, 0 | 22,500 | no |
| High | 2 | 4× | 2048 | 22, 12, 1 | 48,400 | yes |
| Ultra | 2 | 4× | 4096 | 34, 16, 2 | 78,400 | yes |

**Automatic** picks a tier from the GPU name and drops one step if the game runs below 26 fps in the first seconds. Menu → Graphics also has a battery saver (30 fps). Add `?rt=0` to the address to switch the ray tracing passes off.

* **Custom ray tracing in shaders.** Browsers have no hardware ray tracing, so Klio marches rays over the island's height map (soft mountain shadows with a real penumbra, in every material) and over the depth buffer (contact shadows and one bounce of global illumination at half resolution with temporal reprojection). See [`src/rt.js`](src/rt.js).
* **GPU grass**: up to 78,400 tufts of three blades whose position, height, density, colour and wind are computed in the vertex shader from `gl_InstanceID` on a grid that follows the camera ([`src/grass.js`](src/grass.js)).
* **Terrain**: a continuous height field with ten photoscanned layers in texture arrays, height based blending, triplanar sampling on slopes, parallax, cloud shadows and ownership borders.
* **Water** with planar reflections, flowing river normals, caustics, wet shores and foam.
* **Procedural models**: houses for every age placed by their footprint along streets ([`src/houses.js`](src/houses.js), [`src/city.js`](src/city.js)), landmark buildings ([`src/landmarks.js`](src/landmarks.js)), people with 20 bone skeletons and clothing by age and civilisation, deer and sheep with leg animation in the shader ([`src/animals.js`](src/animals.js)), leaf clump tree crowns ([`src/foliage.js`](src/foliage.js)).
* Three.js r170, HDRI sky, bloom, tilt shift, aerial perspective and colour grading per age.

## Spaced repetition

[`src/srs.js`](src/srs.js) is a compact FSRS 5 implementation (19 default weights, desired retention 0.9, short term stability for same day reviews). A correct answer is rated *good*, a partly correct one *hard*, a wrong one *again*, and a fast correct answer on a card you already know is rated *easy*. Cards move through four levels: new, learning, reinforcing and mastered. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## What is different from the hosted version

| Hosted version ([klio.xtrslab.com](https://klio.xtrslab.com)) | Open source edition |
|---|---|
| Slovenian and English, chosen automatically | English |
| Sign in (Google or email code) and cloud saves | No accounts, progress stays in this browser |
| Shared worlds with up to 12 real players, knowledge contests between players | Single player island, or `?mock=8` with simulated clans |
| Private island for up to four friends | Not included |
| AI tasks through the Klio server | AI tasks with your own key, straight to the provider |
| World leaderboard, Archive with the original flashcard app | Not included |

Server code, deployment scripts, keys and infrastructure identifiers are not part of this repository.

## Project structure

```
src/
  main.js        engine: renderer, camera, light, post-processing, graphics tiers, sound, input, boot
  game.js        rules, state, actions, towns, rivals, daily practice, sessions, interface
  quiz.js        nine question types, learning sessions, card selection, storage
  srs.js         FSRS 5, weak topics, profile, ranks
  gen.js         extra questions generated from the material
  ai.js          optional AI tasks with your own key
  chronicle.js   the Chronicle views
  content.js     ages, buildings, town levels, finds, civilisations, version history
  world.js       terrain, water, clouds, vegetation, particles
  grass.js       GPU grass
  rt.js          ray traced shadows and global illumination
  city.js        town quarters: streets, houses, gardens, walls
  houses.js      houses for every age
  landmarks.js   museum, Tower of Time, irrigation canal
  models.js      buildings, people, materials
  animals.js     deer and sheep
  foliage.js     tree crowns and trunks
  assets.js      GLB, texture and HDRI loading, triplanar materials, wind
  map.js         island and continent generation
  mp.js          clan colours and the offline simulated world
  auth.js        local profile and Reset
  lang.js        edition flags
  util.js        random numbers, noise, hex grid helpers
  data_raw.js    the study material (served as data.js)
  index.html     all styles and the loading screen
public/          3D models, textures, HDRI and icons
scripts/         build and a tiny static server
docs/            architecture, content format, credits and screenshots
```

## Credits

* 3D models, textures and the HDRI sky: [Poly Haven](https://polyhaven.com), CC0. See [docs/CREDITS.md](docs/CREDITS.md).
* Water normals from the [three.js](https://threejs.org) examples, MIT.
* Fonts: Cinzel, Forum, Instrument Sans and Geist Mono from Google Fonts (SIL Open Font License).

## License

MIT, see [LICENSE](LICENSE). Made by [Nik Bogataj](https://github.com/nikb12e) · [XTRSlab](https://xtrslab.com).
