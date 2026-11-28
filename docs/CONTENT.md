# Study material

Klio teaches whatever is in [`src/data_raw.js`](../src/data_raw.js). The build copies it to `dist/data.js`, and it defines one global object:

```js
window.KLIO = { topics, cards, questions, column, sources, species, civs, files };
```

## Concepts (`cards`)

A concept is one thing to remember. It has an id, a topic, a question and the full answer from the notes.

```js
['ere-ogenj', 'clovek', 'What do we know about Homo erectus and fire?', 'It was probably one of the first to control fire.'],
```

The answer is shown after mistakes, in the summary, in the Chronicle and on the loading screen. FSRS schedules concepts, not questions.

## Questions (`questions`)

Every question belongs to a concept (`c`). Give each concept at least two questions of different kinds so the relearning round can ask something new.

| Kind | Helper | Fields |
|---|---|---|
| Multiple choice | `mc(c, q, right, wrong[], ex?)` | one right answer, two or three wrong ones |
| True or false | `tf(c, q, truth, ex?)` | `truth` is a boolean, `ex` explains a false statement |
| Typed answer | `inp(c, q, accept[], ex?, { num?, show? })` | `accept` lists accepted answers, compared after lower casing and removing accents and punctuation; one typo in an answer of five letters or more counts as partly correct; `num: true` compares digits only (years); `show` is the answer shown after a mistake |
| Ordering | `ord(c, q, items[], ex?)` | items in the correct order |
| Matching | `mat(c, q, pairs[[left, right]], ex?)` | pairs of left and right items |
| Sorting | `srt(c, q, { group: [items] }, ex?)` | items grouped under their group name |

Mark anything that is not in your source notes with `Q[Q.length - 1].extra = true`.

## Ages, buildings and research (`src/content.js`)

The material is connected to the game in `content.js`:

* `STAGES[k].cards` lists the concept ids taught in age `k`. The council of elders tests these, and the age is mastered when their average mastery reaches 60%.
* `BUILD[type].req` is the concept you must answer correctly to research that building.
* `CIVS[id].card` is the concept asked when you choose a civilisation.
* `timeDrill()` in `game.js` selects timeline questions by id pattern; adapt the regular expression if your ids differ.

If you replace the material, update these ids. The game skips any id that has no questions.

## Chronicle data

| Field | Used for |
|---|---|
| `species` | the timeline (`t: [from, to]` in years ago), the stature line-up (`g`: height, lean in degrees, leg and arm length, width, `quad` for walking on all fours), the facts table, the look of the people on the island and generated questions. Keep at least one species. |
| `column` | the time column (newest first). `era: 'p'` is prehistory, `'z'` history, `vein: true` is the boundary line. `grp: 'Metal Age'` groups the metal ages for a generated ordering question. |
| `civs` | the river maps (`r` river paths, `c` canal paths in a 110 × 150 SVG box) and the civilisation and river questions. |
| `sources` | the kinds of historical sources, where they are kept (`keep`) and an optional `tag`; used by excavations and the museum. |

## Generated questions (`src/gen.js`)

From the data above, `gen.js` builds:

* *How do you recognise X?* for every species with at least two facts, with multiple choice questions on facts unique to that species and a false statement borrowed from another species,
* ordering and *which came first* questions from `species[].t`,
* ordering of the prehistoric and historical periods and matching them with their dates from `column`,
* matching civilisations with rivers from `civs`.

Facts whose label starts with *Time* or *Named* are not used for recognition questions.

## Checklist for new material

1. Every concept id used in `STAGES`, `BUILD` and `CIVS` exists in `cards` and has questions.
2. Every question's `c` points to an existing concept.
3. Run `npm run dev`, open Menu → Knowledge tree and check that every age shows its concepts.

## AI tasks

If you enable AI tasks (Menu → AI tasks, with your own key), Klio sends the question and the answer of up to six concepts you are learning to the model and asks for new tasks that use only those facts. The answer text of each concept is therefore the "note" the model works from: the more complete it is, the better the tasks. Generated tasks are validated (type, length, required fields), stored on the device and used like the questions in `data_raw.js`.
