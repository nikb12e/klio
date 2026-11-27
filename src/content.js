/* Klio game · ages, buildings and their link to the study material */

export const STAGES = [
  { id: 'predniki', era: 'Evolution', name: 'Ancestors', year: '25 to 14 million years ago', sp: 'pro',
    cards: ['pro-cas', 'pro-telo', 'pro-ime', 'pro-oko', 'ram-mere', 'ram-lob', 'ram-oko'],
    intro: 'Your clan are still the ancestors of humans: Proconsul and Ramapithecus in warm tropical forests. Explore the island, gather food and learn where we come from.' },
  { id: 'avs', era: 'Evolution', name: 'Australopithecus', year: '4.2 to 2 million years ago', sp: 'avs',
    cards: ['avs-cas', 'avs-mozg', 'avs-telo', 'avs-lucy'],
    intro: 'The clan has come down to the ground. Australopithecus lives on the ground and in trees, with a small brain and an ape-like face.' },
  { id: 'hab', era: 'Evolution', name: 'Homo habilis', year: '2.4 to 1.4 million years ago', sp: 'hab',
    cards: ['hab-ime', 'hab-cas', 'hab-telo'],
    intro: 'Handy man walks on two legs and grips a stone with his fingers. Toolmaking begins.' },
  { id: 'ere', era: 'Evolution', name: 'Homo erectus', year: '1.89 million to 110,000 years ago', sp: 'ere',
    cards: ['ere-ime', 'ere-cas', 'ere-telo', 'ere-ogenj', 'ere-orod'],
    intro: 'Upright man has long legs, makes Acheulean hand axes and was probably among the first to control fire.' },
  { id: 'hei', era: 'Evolution', name: 'Homo heidelbergensis', year: '700,000 to 200,000 years ago', sp: 'hei',
    cards: ['hei-cas', 'hei-telo', 'hei-biv'],
    intro: 'A tall and stocky people that works together in groups and builds simple shelters.' },
  { id: 'nea', era: 'Evolution', name: 'Neanderthal', year: '400,000 to 40,000 years ago', sp: 'nea',
    cards: ['nea-cas', 'nea-telo', 'nea-nos', 'nea-skrb'],
    intro: 'Muscular Neanderthals care for the injured and deliberately bury their dead.' },
  { id: 'sap', era: 'Evolution', name: 'Homo sapiens sapiens', year: '300,000 years ago to today', sp: 'sap',
    cards: ['sap-cas', 'sap-telo', 'sap-pos', 'c-zap'],
    intro: 'Homo sapiens sapiens appears, the only human species still alive today. Stories are passed down from generation to generation.' },
  { id: 'kamen', era: 'Stone Age', name: 'Neolithic', year: 'around 7000 BC', sp: 'sap',
    cards: ['u-def', 'u-praz', 'u-del', 'u-kam', 'k-pol'],
    intro: 'Prehistory continues. You move from the Paleolithic (Old Stone Age) to the Neolithic (New Stone Age): the first permanent settlements with clay houses and fields appear in the Near East.' },
  { id: 'kovine', era: 'Metal Age', name: 'Metal Age', year: '4th to 1st millennium BC', sp: 'sap',
    cards: ['u-kov', 'u-zel'],
    intro: 'After the Stone Age comes the Metal Age: first the Copper Age, then the Bronze Age and finally the Iron Age with its Hallstatt and La Tène periods.' },
  { id: 'pisava', era: 'Writing', name: 'Writing and sources', year: 'around 3500 BC', sp: 'sap',
    cards: ['u-pis', 'v-vrs', 'v-pis', 'v-ust', 'v-zan', 'v-avd'],
    intro: 'Writing ends prehistory and begins history. Historians learn about it from oral, written, audiovisual and material sources.' },
  { id: 'civ', era: 'Antiquity', name: 'First civilisation', year: 'Antiquity', sp: 'sap',
    cards: ['k-kje', 'k-iri', 'k-egi', 'k-mez', 'k-ind', 'k-kit', 'k-ust'],
    intro: 'The first civilisations arise along great rivers, where irrigation develops. Choose which civilisation your clan will become.' },
  { id: 'zgod', era: 'History', name: 'Periods of history', year: '3500 BC to today', sp: 'sap',
    cards: ['u-sta', 'u-sre', 'u-nov', 'u-mod', 'u-zap', 'v-kus'],
    intro: 'All of history lies ahead: Antiquity, the Middle Ages, the Modern Age and the Contemporary Age. Pass the last council and raise the Tower of Time.' },
  { id: 'konec', era: 'History', name: 'Tower of Time', year: 'today', sp: 'sap', cards: [],
    intro: 'Every age is behind you. Raise the Tower of Time and connect prehistory with the present day.' },
];

/* buildings: age, cost (z supplies, k knowledge), effect (cap housing, z supplies per day, kx percent more knowledge for correct answers) */
export const BUILD = {
  tabor:     { name: 'Camp', st: 0, cost: {}, cap: 4, z: 2, hidden: true, desc: 'The clan’s first gathering place.' },
  naselje:   { name: 'Settlement', st: 0, cost: {}, cap: 3, z: 2, hidden: true, desc: 'A settlement of the clan: people, houses and the territory around them. It grows with the ages.' },
  zavetje:   { name: 'Tree nests', st: 1, cost: { z: 3, k: 1 }, cap: 3, req: 'avs-telo', desc: 'Australopithecus lives on the ground and in trees. It sleeps in nests in the treetops.' },
  delavnica: { name: 'Tool workshop', st: 2, cost: { z: 3, k: 2 }, z: 2, req: 'hab-ime', desc: 'The stone tools of handy man.' },
  ognjisce:  { name: 'Hearth', st: 3, cost: { z: 3, k: 2 }, cap: 1, kx: 10, req: 'ere-ogenj', desc: 'Controlled fire: warmth, protection and stories by the fire.' },
  koca:      { name: 'Branch shelters', st: 4, cost: { z: 4, k: 2 }, cap: 4, req: 'hei-biv', desc: 'Simple shelters the group builds together.' },
  svetisce:  { name: 'Ancestral burial ground', st: 5, cost: { z: 3, k: 3 }, kx: 10, req: 'nea-skrb', desc: 'Deliberate burial and care for members of the clan.' },
  krog:      { name: 'Storytellers’ circle', st: 6, cost: { z: 2, k: 3 }, kx: 15, req: 'c-zap', desc: 'By the fire, stories are passed from generation to generation: oral sources.' },
  polje:     { name: 'Field', st: 7, cost: { z: 1, k: 2 }, z: 2, flat: true, req: 'k-pol', desc: 'Farming brings permanent settlements.' },
  hisa:      { name: 'Clay houses', st: 7, cost: { z: 4, k: 3 }, cap: 5, flat: true, req: 'u-kam', desc: 'The first permanent settlements with clay houses.' },
  rudnik:    { name: 'Copper mine', st: 8, cost: { z: 2, k: 3 }, z: 3, hill: true, req: 'u-kov', desc: 'Ore for the first metal age, the Copper Age.' },
  kovacnica: { name: 'Bronze foundry', st: 8, cost: { z: 6, k: 4 }, z: 2, kx: 10, req: 'u-zel', desc: 'Bronze, then iron: Hallstatt and La Tène.' },
  arhiv:     { name: 'House of Tablets', st: 9, cost: { z: 5, k: 4 }, kx: 20, req: 'v-pis', desc: 'Written sources: today they are kept in archives, libraries and the national library.' },
  kanal:     { name: 'Irrigation canal', st: 10, cost: { z: 2, k: 3 }, z: 3, river: true, flat: true, req: 'k-iri', desc: 'Irrigation along a great river.' },
  spomenik:  { name: 'Monument of civilisation', st: 10, cost: { z: 10, k: 6 }, kx: 25, flat: true, one: true, req: 'k-kje', desc: 'The great building of your river civilisation.' },
  muzej:     { name: 'Museum', st: 11, cost: { z: 7, k: 5 }, kx: 20, flat: true, one: true, req: 'v-kus', desc: 'Material sources are kept in museums. A curator guides visitors.' },
  stolp:     { name: 'Tower of Time', st: 12, cost: { z: 14, k: 10 }, flat: true, one: true, win: true, req: 'u-mod', desc: 'Antiquity, the Middle Ages, the Modern Age, the Contemporary Age. Victory.' },
};

/* the clan's city grows with the ages: name, core building, houses around it, walls */
export const CITY = [
  { st: 0, name: 'Nesting grove', core: 'gnezdo', hut: 'gnezdo', wall: 0, n: 1 },
  { st: 2, name: 'Stoneworkers’ camp', core: 'delavnica', hut: 'gnezdo', wall: 0, n: 1 },
  { st: 3, name: 'Fireside camp', core: 'ognjisce', hut: null, wall: 0 },
  { st: 4, name: 'Hamlet', core: 'ognjisce', hut: 'koca', wall: 0 },
  { st: 6, name: 'Storytellers’ village', core: 'krog', hut: 'koca', wall: 0 },
  { st: 7, name: 'Permanent settlement', core: 'hisa', hut: 'hisa', wall: 1 },
  { st: 8, name: 'Fortified settlement', core: 'kovacnica', hut: 'hisa', wall: 2 },
  { st: 9, name: 'City of scribes', core: 'arhiv', hut: 'hisa', wall: 2 },
  { st: 10, name: 'Capital', core: 'spomenik', hut: 'hisa', wall: 2 },
];

/* supplies per day for an unbuilt tile, by terrain type */
export const BIOME_Z = { obala: 1, ravnica: 2, travnik: 1.5, gozd: 2, hrib: 2, gora: 1.5, puscava: 1 };

export const RES = {
  hrana: { name: 'Food' }, les: { name: 'Wood' }, kamen: { name: 'Stone' }, kovina: { name: 'Metal' }, znanje: { name: 'Knowledge' },
};

/* excavation finds: they teach the kinds of historical sources */
export const FINDS = [
  { name: 'a stone hand axe', kind: 'mat' }, { name: 'a decorated clay pot', kind: 'mat' },
  { name: 'a bone with carved lines', kind: 'mat' }, { name: 'a bronze bracelet', kind: 'mat' },
  { name: 'a clay tablet with cuneiform', kind: 'pisni' }, { name: 'a papyrus scroll with writing', kind: 'pisni' },
  { name: 'a tale told by the oldest woman of the clan', kind: 'ustni' }, { name: 'a folk tale about the great river', kind: 'ustni' },
  { name: 'the remains of a hearth and charcoal', kind: 'mat' }, { name: 'a traveller’s experience written down', kind: 'ustni' },
  { name: 'a seal with an inscription', kind: 'pisni' }, { name: 'a stone quern for grinding grain', kind: 'mat' },
];
export const SRC_KINDS = { ustni: 'Oral source', pisni: 'Written source', avdio: 'Audiovisual source', mat: 'Material source' };

export const CIVS = {
  egi: { name: 'Egypt', card: 'k-egi', mon: 'A pyramid' },
  mez: { name: 'Mesopotamia', card: 'k-mez', mon: 'A ziggurat' },
  ind: { name: 'India', card: 'k-ind', mon: 'A city citadel' },
  kit: { name: 'China', card: 'k-kit', mon: 'A gated wall' },
};

export const VERSIONS = [
  { v: '3.7.1', date: '27 Nov 2026', title: 'Open source edition',
    items: [
      '<b>Open source.</b> Klio is now available as an English open source project under the MIT licence. Everything runs in the browser: no accounts, no servers and no API keys. Progress is saved in localStorage.',
      '<b>Your own material.</b> All study content lives in <code>src/data_raw.js</code>. Replace it with your own notes and the game builds its questions, buildings and chronicle from them.',
      '<b>Scouts without a distance limit.</b> You can send scouts to any tile in the fog, however far away. The cost grows with distance up to 6 supplies, and the journey takes longer for distant targets.',
      '<b>Fixes.</b> Older saves without a recorded capital no longer fail to start when the rival peoples are created, and the names in the Chronicle’s stature line-up no longer overlap.',
    ] },
  { v: '3.7', date: '27 Nov 2026', title: 'Icon, loading screen and names of peoples',
    items: [
      '<b>New app icon.</b> A golden Tower of Time in a hexagonal window at sunset above a river, surrounded by a time dial.',
      '<b>New loading screen.</b> A rotating time dial with the ages from the ancestors to the present, progress around the game emblem and spaced repetition while you wait: every few seconds a concept appears with its answer.',
      '<b>Names of peoples.</b> Rivals are named after a guardian animal (People of the Deer, Falcon, Bison) and the leaderboard shows their direction from your capital.',
    ] },
  { v: '3.6', date: '27 Nov 2026', title: 'Interface and mood by age',
    items: [
      '<b>The interface changes with the age.</b> Stone and bone in evolution and the Stone Age, bronze in the Metal Age, lapis and gold in writing and antiquity, deep blue and gold in history.',
      '<b>Mood of the age.</b> Colour grading changes with the age: prehistory is warm and hazy, antiquity bright and saturated, history neutral.',
      '<b>Light dust.</b> On the high and ultra tiers, tiny motes of dust and pollen float in the sunlight, tinted by the age.',
      '<b>Ambient occlusion on high.</b> On desktop the high tier now darkens the contact between buildings, trees and rocks and the ground; ultra uses more samples.',
    ] },
  { v: '3.5', date: '27 Nov 2026', title: 'Rivals, scouts, armies and a leaderboard',
    items: [
      '<b>Rivals.</b> Three more peoples live on the island with their own territory, cities and banners. Every day they learn, grow, expand and advance through the ages. The more they know, the faster they grow.',
      '<b>Scouts.</b> You have to discover the peoples first. Scouts march into the distant fog, and a correct answer widens their view. Discovering a people earns +2 knowledge.',
      '<b>Armies and battles of knowledge.</b> Train warriors in your capital (correct answer +2, mistake +1). Attack a border tile or a rival capital in a battle where every correct answer counts double. Take their capital and the people join your clan.',
      '<b>Defence.</b> Rivals can attack your border. Repel them with correct answers or lose a border tile.',
      '<b>Knowledge contest.</b> Once a day with each people: 5 questions against their knowledge. Victory brings +3 knowledge and 5 days of peace.',
      '<b>Historically accurate scenes.</b> Fire appears only with Homo erectus. Ancestors and Australopithecus sleep in tree nests, Homo habilis has a stoneworkers’ camp without fire, shelters arrive with Homo heidelbergensis, and palisades, banners and fields come with the Neolithic.',
      '<b>Replacing buildings.</b> Any building except the capital and settlements can be torn down for half its supplies and replaced.',
      '<b>Leaderboard.</b> Your clan and the rivals ranked by points: age, mastered concepts, territory, people, army and settlements.',
    ] },
  { v: '3.4', date: '27 Nov 2026', title: 'Upgrades, settlements, civilisations and a new menu',
    items: [
      '<b>Building upgrades.</b> Every building can be upgraded to level 2 and 3 (effect ×1.5 and ×2). An upgrade succeeds only after a correct answer; otherwise you keep your supplies.',
      '<b>Settlements.</b> Found a new settlement at least three tiles from your capital and other settlements. It brings +3 housing, +2 supplies per day and the surrounding territory, has its own banner and grows with the ages.',
      '<b>Buildings by civilisation.</b> From the first civilisation on, buildings use the material of your civilisation: sandstone for Egypt, clay for Mesopotamia, brick for India, wood for China.',
      '<b>Fields around the capital.</b> From the Neolithic on, bands of fields appear around the city and the forest recedes.',
      '<b>New menu.</b> The clan’s path through time with age medallions, rank and XP, day streak, knowledge, sprint record and a grid of tiles.',
      '<b>More ways to learn.</b> Quick challenge (60 seconds), Timeline (questions about dates and order only), Museum of finds with practice on historical sources, and three daily quests worth +3 knowledge each.',
    ] },
  { v: '3.3', date: '27 Nov 2026', title: 'Buildings grow with the ages, quitting practice',
    items: [
      '<b>Close button in practice.</b> Any practice round, quest or council can be closed. Answers so far are saved and knowledge stays. An interrupted morning round does not start a new day; an interrupted council has no consequences.',
      '<b>Buildings evolve with the ages.</b> In a new age buildings take on the new look: hide shelters become branch shelters and then clay houses, the tool workshop becomes a bronze foundry, the hearth a storytellers’ circle and the circle a house of tablets (from oral to written sources).',
      '<b>Better interface.</b> A title bar in practice, clearer feedback icons for correct, partly correct and wrong answers, and building panels with a title bar.',
    ] },
  { v: '3.2', date: '27 Nov 2026', title: 'Game-style interface and more material',
    items: [
      '<b>Game-style interface.</b> Round medallions at the bottom (Practice, Knowledge tree, Chronicle, Council of elders) and a large round New day button. Goals of the age are collapsed by default.',
      '<b>More material.</b> 12 new concepts and 47 questions generated from the notes data: identify a species by a trait, order species in time, which species came first, the periods of prehistory and history in order, match a period with its dates and civilisations with rivers.',
      '<b>People.</b> Smaller and in proportion to the houses, with varied skin and hair colours, fur capes in early ages and belted tunics.',
    ] },
  { v: '3.1.1', date: '27 Nov 2026', title: 'Startup fix',
    items: [
      '<b>Startup fix.</b> The game failed to start for older saves without a recorded capital. Klio now finds it (the camp or the first tile of territory) and progress stays.',
    ] },
  { v: '3.1', date: '27 Nov 2026', title: 'A growing civilisation, research and four graphics tiers',
    items: [
      '<b>The clan’s city grows through the ages.</b> Nesting grove, Fireside camp, Hamlet, Storytellers’ village, Permanent settlement, Fortified settlement, City of scribes and Capital: more houses, a palisade, stone walls with towers, a banner, paved ground and the monument of your civilisation.',
      '<b>Research like in Civilization.</b> Every building requires a concept from the notes. A correct answer unlocks it (Eureka, +1 knowledge).',
      '<b>Golden age.</b> A morning round with at least 90% correct answers brings 3 days of +25% supplies and knowledge.',
      '<b>Strategy game interface.</b> A city banner above the capital, a round island minimap, notifications on the right and a capital panel.',
      '<b>Four graphics tiers.</b> Low, Medium, High and Ultra, plus Automatic by device, which lowers the tier if the game runs too slowly.',
    ] },
  { v: '3.0', date: '27 Nov 2026', title: 'Learning is the engine of the game',
    items: [
      '<b>FSRS 5 spaced repetition.</b> Every concept comes back just before you would forget it.',
      '<b>Relearning round.</b> A wrong answer comes back in the same round with a different question until you fix it. A fixed mistake earns knowledge.',
      '<b>Every action is a question.</b> Exploring, claiming, building, excavating, talking by the fire and daily events all trigger a question. A new day starts a morning round of 8 questions that sets the harvest.',
      '<b>New economy.</b> Only knowledge (from correct answers) and supplies (from territory). Buildings such as the Hearth and the House of Tablets increase the knowledge earned per correct answer.',
      '<b>Knowledge tree.</b> Every concept is a node coloured by mastery. A new age requires at least 60% mastery. If the council fails, you fix your mistakes first and keep your knowledge.',
      '<b>Chronicle.</b> A logarithmic timeline of who lived when, a comparison of species’ stature and posture, periods as layers in the ground and the rivers of the first civilisations.',
      '<b>Practice.</b> Review, Fix mistakes, New material, Mixed round and Weak topics. XP, ranks from Apprentice to Keeper of Time, a day streak and a daily goal of 40 answers.',
      '<b>Graphics.</b> Ambient occlusion (GTAO) on desktop, sharper shadows, cloud shadows drifting over the land and flocks of birds.',
    ] },
  { v: '2.1', date: '27 Nov 2026', title: 'Photoreal graphics',
    items: [
      '<b>New terrain.</b> A continuous landscape with photoscanned textures of grass, forest floor, sand, dry earth, rock and snow, blended by slope and height. Source: Poly Haven (CC0).',
      '<b>Real 3D models.</b> Photoscanned trees, shrubs, ferns, rocks, stumps, a fire pit, pots, baskets, barrels and buckets. Buildings use reed, clay, wood, leather, brick and sandstone materials.',
      '<b>Light and water.</b> An HDRI sky for lighting and reflections, water with waves, foam and depth.',
      '<b>Clouds instead of fog.</b> The unexplored island is covered by clouds that part as you explore.',
    ] },
  { v: '2.0', date: '27 Nov 2026', title: 'Klio becomes a 3D strategy game',
    items: [
      '<b>A clan through time.</b> A turn-based 3D strategy game: lead a clan across an island with a great river, from the ancestors of humans to the first civilisation.',
      '<b>13 ages.</b> Six stages of human evolution, the Stone Age, the Metal Age, writing and sources, the first river civilisation and the periods of history.',
      '<b>Building with knowledge.</b> 16 buildings, from the camp and hearth to a pyramid or ziggurat. Every building triggers a question.',
      '<b>Council of elders.</b> You reach a new age only by answering questions from the current one correctly.',
      '<b>Excavations.</b> Finds are hidden on the island. When you excavate one, you decide what kind of historical source it is.',
      '<b>People evolve.</b> Height, posture, fur and tools follow the descriptions of each species.',
    ] },
  { v: '1.1', date: '27 Nov 2026', title: 'Version history',
    items: [
      '<b>Version history.</b> A screen with every update by version.',
    ] },
  { v: '1.0', date: '27 Nov 2026', title: 'First release',
    items: [
      '<b>Four topics:</b> introduction to history, historical sources, human evolution and the first civilisations. 56 concepts in total.',
      '<b>112 questions</b> of six types: multiple choice, true or false, typed answer or year, ordering, matching and sorting into groups.',
    ] },
];
