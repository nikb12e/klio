# Architecture

Klio is plain JavaScript (ES modules) bundled with esbuild and rendered with Three.js r170. There is no framework and no backend: the page is `index.html` (all styles and the loading screen), `data.js` (the study material) and `game.js` (the bundle). This edition has no accounts and no server; the only network requests are the static assets and, if you enable them, the AI requests to the provider you chose.

## Boot

1. `index.html` shows the loading screen. A small inline script cycles a random concept from `window.KLIO.cards` every 4.8 seconds, so you review while the assets load.
2. `data.js` defines `window.KLIO` (topics, cards, questions, time column, sources, species, civilisations).
3. `main.js` loads the assets (`assets.js`), builds the shared materials (`models.js`) and creates the `Engine`. With `?mock=N` it generates the large continent and a `MockMP` world with N simulated clans (`mp.js`); otherwise it builds a single island.
4. `Engine` sets up the renderer, camera, sun, sky, post-processing (including the ray tracing pass) and the world (`world.js`) step by step, refreshing the loading screen between steps, then creates the `Game` (`game.js`), which loads or creates the save and builds the interface.

## Modules

| Module | Responsibility |
|---|---|
| `main.js` | `Engine`: renderer, camera, sun with a shadow camera that follows the view, graphics tiers and adaptive quality, post-processing (ray tracing, GTAO, bloom, tilt shift, grading), birds, light motes, sound, input |
| `game.js` | `Game`: state, economy, actions on tiles, research, daily practice and ages, towns and their levels, rivals and battles, expeditions, every modal and the HUD |
| `quiz.js` | storage wrapper, grading, card and question selection, `runSession` (a learning round with the relearning round), `renderQuestion` (nine question types), `addQuestions` for AI tasks |
| `srs.js` | FSRS 5, card levels, weakness, weak topics, XP ranks, day streak |
| `gen.js` | extra concepts and questions generated from the species, time column and civilisations data, plus odd one out and timeline tasks |
| `ai.js` | optional AI tasks with your own key: settings window, requests to OpenRouter, Anthropic or OpenAI, validation, local cache and daily limit |
| `chronicle.js` | the Chronicle: SVG timeline, stature line-up, time column, river maps, cards of the age |
| `content.js` | ages (`STAGES`), buildings (`BUILD`), town levels (`CITY_LV`), capital stages (`CITY`), terrain yields, finds, civilisations, version history |
| `world.js` | height field and terrain shader, water and reflections, clouds over unexplored land, instanced vegetation in chunks, grass density, particles, tile ownership and selection |
| `rt.js` | ray tracing: `rtInject` adds height map sun shadows to every material, `RTPass` does contact shadows and global illumination on the depth buffer |
| `grass.js` | GPU grass around the camera |
| `city.js` | town quarters: street rows, ring road, square, gardens, walls, house placement by footprint with collision tests |
| `houses.js` | procedural houses for each age and civilisation |
| `landmarks.js` | museum, Tower of Time, irrigation canal |
| `models.js` | procedural buildings for every type and age, people with skeletons, shared materials, `bake` to merge static meshes |
| `animals.js` | deer and sheep herds with shader animated legs |
| `foliage.js` | leaf clump crowns and trunks |
| `assets.js` | GLB, texture array and HDRI loading, triplanar PBR materials, wind and alpha coverage fixes |
| `map.js` | island and continent generation: relief, rivers, biomes, start points |
| `mp.js` | clan colours, the multiplayer interface without a network, the offline `MockMP` world |
| `auth.js` | local profile; `logout` is the Reset that erases all `klio:` keys |
| `lang.js` | edition flags (English, open source) |
| `util.js` | seeded random numbers, value noise, hex grid maths, GLSL noise |

## State and storage

Everything lives in `localStorage` under the `klio:` prefix.

| Key | Contents |
|---|---|
| `klio:igra` | the game state: day, age, supplies `z`, knowledge `k`, people, owned and revealed tiles, buildings and their levels, towns and town levels, finds, army, rivals, daily practice (`pd`: days, streak, shields), the day's learning (`dl`), research target |
| `klio:seed` | the island seed |
| `klio:p` | one FSRS record per concept |
| `klio:w` | weak topics (moving average of mistakes per age) |
| `klio:prof` | profile: XP, total answers, daily counters, streak, records |
| `klio:mute`, `klio:haptic`, `klio:fps30` | sound off, vibration, battery saver |
| `klio:gfx`, `klio:gfxAuto` | manually chosen graphics tier, tier chosen by the adaptive quality check |
| `klio:ai` | AI provider, key and model (only if you saved one) |
| `klio:aiq1:en` | AI tasks generated so far (at most 12 per concept) |
| `klio:aiuse` | AI requests today (limit 40) |

Menu → Reset (tap twice) removes every `klio:` key. Menu → New game resets only the island; your learning history stays.

## Daily practice and ages

* `vaje()` builds a round of 12 tasks from the current age's concepts and everything due for review. The day counts if every task was answered and at least half of the first attempts were correct; only one round counts per calendar day.
* `pdNeed()` is 2 days for the first three ages and 3 days from Homo erectus on. When the count is reached, `enterEra()` advances the age, rebuilds the town and opens the chronicle of the new age.
* A completed day gives `2 + min(5, streak − 1)` knowledge. Every 7 days of streak add a shield (at most 2); a shield is spent automatically when exactly one day was missed.

## Learning engine

### FSRS 5 (`srs.js`)

* 19 default FSRS 5 weights, decay −0.5, factor 19/81, desired retention 0.9.
* Ratings: wrong 1 (again), partly correct 2 (hard), correct 3 (good). A correct answer in under 6 seconds on a card with at least two correct first attempts in a row, on a question that is not a hard type, is rated 4 (easy).
* Reviews less than half a day apart use short term stability: `S × e^(w17 × (g − 3 + w18))`.
* The interval is `S / factor × (0.9^(1/decay) − 1)` days, at most one day after a lapse and at least ten minutes.
* Each record keeps `S`, `D`, `reps`, `lapses`, `last`, `due`, `seen`, `ok`, the last 12 first attempts (`hist`), an error counter that heals with correct answers, and the last question kind.

### Levels and mastery

| Level | Condition | Mastery value |
|---|---|---|
| new | never answered | 0 |
| learning | last first attempt wrong | up to 0.12 |
| reinforcing | one correct first attempt in a row | 0.35 to 0.5 |
| mastered | two in a row and stability of at least one day | 0.75 to 1 |

Mastery values are multiplied by the current recall probability. The council of elders (an optional exam that also opens the next age) needs the average over the age's cards to reach 0.6.

### Weakness and weak topics

* Concept weakness: `lapses × 2 + errors × 0.6 + (1 − accuracy) × 4 + (1 − R) × 5 + D / 5`.
* Weak topics: an exponential moving average of the mistake rate per age with a half life of 10 days.

### Building a round (`quiz.js`)

`buildQueue(pool, n, { fresh, newMax })` takes due cards first (lowest recall), then up to `newMax` new cards from the current age, then mistakes, then the most forgotten cards, and interleaves them so that consecutive cards come from different ages where possible.

`questionFor(id)` picks a different question kind than last time. New cards get multiple choice or true or false; mastered cards get the harder kinds (typed answer, ordering, matching, sorting, complete the sentence, odd one out, timeline). AI tasks (if enabled) get a small extra weight so they appear regularly.

### The relearning round

A wrong answer schedules the same concept again two questions later with a different question, up to three times (`maxRedo`). Only the first attempt goes into the history, so fixing a mistake helps you without hiding it from the scheduler.

### Rewards

| Event | Knowledge | XP |
|---|---|---|
| correct first attempt | 1, +1 for a hard question kind, +1 for a due card, +1 on every third answer of a streak | 10 + streak (up to +10) |
| fixed mistake | 1 | 6 |
| partly correct (first attempt) | 0.5 | 5 |
| wrong | 0 | 2 |

Knowledge is multiplied by `1 + building bonus + streak (5% per day, up to 50%) + golden age (25%)`.

## Economy and rules (`game.js`)

* **Production per day**: owned tiles yield by terrain, buildings add their `z` multiplied by their level and halved while their concept is due for review, fields get more next to a canal, and people add a little. A golden age multiplies the total by 1.25.
* **Harvest**: `0.6 + min(0.6, correct today / 20 × 0.6) − min(0.25, forgotten buildings × 0.05)`, at least 0.35, of the production.
* **Golden age**: a day with at least 15 answers and 90% correct starts 3 days of +25% supplies and knowledge.
* **Costs in knowledge**: buildings, upgrades (level 2 and 3, effect ×1.5 and ×2), new towns, town growth, warriors and the council (`3 + 2 × age`).
* **Towns**: a new town needs at least 4 tiles of distance on the island and 7 on the large world from every other town. A town grows through five levels only if its new radius does not touch a neighbouring town. Every level adds space, supplies per day and territory.
* **The day's learning**: after 5 correct answers in a day scouts see further, the army trains faster, claiming land returns half the price and events give the full reward.

### Rivals

Three peoples start on the farthest suitable tiles. Each has an accuracy (0.58, 0.66, 0.74) and every day gains knowledge, may advance an age, expands, grows its army and may attack if it borders you. Battles compare your correct answers (counted double), your army and your knowledge multiplier with their army, age and accuracy. Taking their capital makes the people join your clan.

Points on the leaderboard: `age × 100 + mastered concepts × 12 + territory × 3 + people × 2 + army × 4 + settlements × 15`.

## Rendering

* **Terrain**: a continuous height field blended from hex tiles, ten photoscanned layers in `DataArrayTexture`s, height based blending, triplanar sampling on steep slopes, parallax, snow by height, ownership borders in the owner's colour, cloud shadows and a town mask for paving, trodden earth and fields.
* **Ray tracing** (`rt.js`): every PBR material gets a ray march toward the sun over the island's height map, so mountains cast soft shadows with a penumbra far outside the shadow map. A post-processing pass marches screen space rays for contact shadows and, on high and ultra, gathers one bounce of indirect light at half resolution, accumulated over frames with reprojection. Water and clouds are masked out.
* **GPU grass** (`grass.js`): an instanced mesh whose instances are placed from `gl_InstanceID` on a grid snapped to the world around the camera; a density texture (by biome and slope), the height texture and a city mask decide where it grows.
* **Water**: planar reflections on high and ultra, flowing normals along the rivers, depth tint, caustics, foam and a wet shore.
* **Fog of war**: two layers of clouds with a mask of revealed tiles.
* **Vegetation**: instanced GLB trees, shrubs and rocks in chunks with distance culling, procedural leaf clump crowns for distant trees, alpha coverage that keeps foliage dense in small mipmaps.
* **Towns**: houses are placed in rows along streets with oriented bounding box tests against streets, walls, the square and each other, sit on the lowest of 13 ground samples with a deep plinth, and static parts are merged to cut draw calls.
* **Post-processing**: ray tracing, GTAO where ray traced GI is off, bloom, a NaN guard, tilt shift and colour grading per age.
* **Adaptive quality**: if the first seconds run below 26 fps, the tier drops one step and the choice is remembered. Losing the WebGL context reloads the game with a lower tier.

## Interface

The interface is HTML over the canvas. `body[data-era]` switches the theme: stone and bone, bronze, lapis and gold, deep blue and gold. Headings use Cinzel and Forum, text uses Instrument Sans, numbers Geist Mono. On a computer, keys 1 to 4 (or A to D) answer, Enter continues, and N, V, D, K, L, S, H, M, Z and Esc open the main screens.

## Internal identifiers

Concept, age, building and terrain identifiers (`avs-telo`, `kamen`, `ognjisce`, `gozd` and so on) come from the original Slovenian version and are kept as stable keys. Everything the player sees is English.
