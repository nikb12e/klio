# Architecture

Klio is plain JavaScript (ES modules) bundled with esbuild, rendered with Three.js r170. There is no framework and no backend: the page is `index.html` (all styles and the loading screen), `data.js` (the study material) and `game.js` (the bundle).

## Boot

1. `index.html` shows the loading screen. A small inline script cycles a random concept from `window.KLIO.cards` every 4.8 seconds, so you review while the assets load.
2. `data.js` defines `window.KLIO` (topics, cards, questions, time column, sources, species, civilisations).
3. `main.js` loads the assets (`assets.js`), builds the shared materials (`models.js`) and creates the `Engine`.
4. `Engine` sets up the renderer, camera, sun, sky, post-processing and the world (`world.js`), then creates the `Game` (`game.js`), which loads or creates the save and builds the interface.

The constructor of `Game` accepts optional multiplayer hooks (`mp`, `mpData`). They are `null` in this build; the branches that use them are kept so a shared-island backend can be added later.

## Modules

| Module | Responsibility |
|---|---|
| `main.js` | `Engine`: renderer, OrbitControls camera, sun with a shadow camera that follows the view, birds, light motes, sound synthesis, input, floating texts, graphics tiers and adaptive quality |
| `game.js` | `Game`: state, economy, actions on tiles, research, council, city and settlements, rivals, battles, every modal, the HUD |
| `quiz.js` | storage wrapper, grading, card and question selection, `runSession` (a learning round), `renderQuestion` (six question types) |
| `srs.js` | FSRS 5, card levels, weakness, weak topics, XP ranks, day streak |
| `gen.js` | generates 12 extra cards and 47 questions from the species, time column and civilisations data |
| `chronicle.js` | the Chronicle: SVG timeline, stature line-up, time column, river maps, cards of the age |
| `content.js` | ages (`STAGES`), buildings (`BUILD`), city stages (`CITY`), terrain yields, finds, civilisations, version history |
| `world.js` | height field, terrain shader, water, clouds over unexplored land, instanced vegetation, particles, tile ownership and selection |
| `models.js` | procedural buildings for every type and age, people whose look follows the species data |
| `assets.js` | GLB, texture array and HDRI loading, triplanar PBR materials, wind in the vertex shader |
| `map.js` | island generation: relief, a river from north to south, biomes, start points |
| `util.js` | seeded random numbers, value noise, hex grid maths, GLSL noise |

## State and storage

Everything lives in `localStorage` under the `klio:` prefix.

| Key | Contents |
|---|---|
| `klio:igra` | the island state (version 3): day, age, supplies `z`, knowledge `k`, people, harvest, owned and revealed tiles, buildings and their levels, finds, settlements, army, rivals, quests, research target |
| `klio:seed` | the island seed |
| `klio:p` | one FSRS record per concept |
| `klio:w` | weak topics (moving average of mistakes per age) |
| `klio:prof` | profile: XP, total answers, daily counters, streak, sprint record |
| `klio:mute` | sound off |
| `klio:gfx` | manually chosen graphics tier |
| `klio:gfxAuto` | tier chosen by the adaptive quality check |

Menu → Reset removes every `klio:` key. Menu → New game resets only the island; your learning history stays.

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

Mastery values are multiplied by the current recall probability. The council of elders needs the average over the age's cards to reach 0.6.

### Weakness and weak topics

* Concept weakness: `lapses × 2 + errors × 0.6 + (1 − accuracy) × 4 + (1 − R) × 5 + D / 5`.
* Weak topics: an exponential moving average of the mistake rate per age with a half life of 10 days.

### Building a round (`quiz.js`)

`buildQueue(pool, n, { fresh, newMax })` takes due cards first (lowest recall), then up to `newMax` new cards from the current age, then mistakes, then the most forgotten cards, and interleaves them so that consecutive cards come from different ages where possible.

`questionFor(id)` picks a different question kind than last time. New cards get multiple choice or true or false; mastered cards get the harder kinds (typed answer, ordering, matching, sorting).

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

* **Production per day**: every owned tile without a building yields half its terrain value (plain, forest and hills 2; meadow and mountains 1.5; coast and steppe 1), buildings add their `z`, fields get +1 on plains and +2 next to a canal, every person adds 0.4. A golden age multiplies the total by 1.25.
* **Harvest**: `0.5 + 0.75 × first attempt accuracy + min(0.15, 0.05 × fixed mistakes)` of the production.
* **Housing**: the sum of building `cap` × level multiplier, +2 from the Neolithic. One person is born per day while there is room.
* **Upgrades**: level 2 costs 1.5× and level 3 costs 2.5× the base price (+2 supplies) and multiply the effect by 1.5 and 2. They need a correct answer.
* **Council**: costs `3 + 2 × age` knowledge, asks 3 to 5 questions from the age plus one older one, and needs 80%.
* **Golden age**: a morning round of at least 4 questions with 90% or more starts 3 days of +25% supplies and knowledge.

### Rivals

Three peoples start on the farthest suitable tiles. Each has an accuracy (0.58, 0.66, 0.74) and every day:

* gains `accuracy × (2 + 0.25 × age)` knowledge and advances an age at `(age + 1) × 9`,
* expands with probability `0.3 + 0.03 × age + 0.004 × knowledge`,
* grows its army towards `3 + 2 × age`,
* may attack (14% per day) if it borders you, is at war and is stronger than you.

Battles compare `correct answers × 2 + your army × 0.6 + knowledge multiplier` with `their army × 0.6 + age × 0.5 + questions × accuracy × 1.2 (+2 at their capital)`. Taking their capital makes the people join your clan.

Points on the leaderboard: `age × 100 + mastered concepts × 12 + territory × 3 + people × 2 + army × 4 + settlements × 15`.

## Rendering

* **Terrain**: a continuous height field blended from hex tiles with Gaussian weights, eight photoscanned layers in `DataArrayTexture`s, biome weights per vertex, triplanar sampling on steep slopes, macro variation, height based snow, ownership borders in the owner's colour, cloud shadows computed in the lighting chunk, and a city mask that blends trodden earth, fields and paving under the capital.
* **Water**: reflections of the HDRI, scrolling normals, depth tint and shore foam.
* **Fog of war**: two layers of clouds with a mask of revealed tiles.
* **Vegetation**: instanced GLB trees, shrubs and rocks plus up to 46,000 grass blades, all with wind in the vertex shader.
* **Post-processing**: GTAO (desktop on high and ultra), UnrealBloom, a NaN guard pass, tilt shift and colour grading that changes with the age.
* **Adaptive quality**: if the first five seconds run below 26 fps, post-processing drops one tier and the choice is remembered.

## Interface

The interface is HTML over the canvas. `body[data-era]` switches the theme: stone and bone (ages 0 to 6), bronze (7 and 8), lapis and gold (9 and 10), deep blue and gold (11 and 12). Headings use Cinzel and Forum, text uses Instrument Sans, numbers Geist Mono.

## Internal identifiers

Concept, age, building and terrain identifiers (`avs-telo`, `kamen`, `ognjisce`, `gozd` and so on) come from the original Slovenian version and are kept as stable keys. Everything the player sees is English.
