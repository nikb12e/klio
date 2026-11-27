
/* Klio · study material. Every statement follows the original history notes.
   Anything not in the notes is marked extra. Replace this file with your own material (see README). */
window.KLIO = (() => {
  const topics = [
    { id: 'uvod', n: 'I', title: 'Introduction to history', sub: 'What history is and how we divide time', pig: 'oker', src: 'History_01_Introduction.md' },
    { id: 'viri', n: 'II', title: 'Historical sources', sub: 'Kinds of sources and where they are kept', pig: 'lapis', src: 'History_02_Sources.md' },
    { id: 'clovek', n: 'III', title: 'Human evolution', sub: 'From Proconsul to Homo sapiens', pig: 'cinober', src: 'History_03_Human_evolution.md' },
    { id: 'civ', n: 'IV', title: 'First civilisations', sub: 'Great rivers and irrigation', pig: 'malahit', src: 'History_04_First_civilisations.md' },
  ];

  /* ---------- concepts: [id, topic, question, answer] ---------- */
  const cards = [
    ['u-def', 'uvod', 'What is history?', 'A humanities discipline that studies people from their very beginnings up to today.'],
    ['u-praz', 'uvod', 'What time span does prehistory cover?', 'From 3.5 million years ago to 3500 BC.'],
    ['u-del', 'uvod', 'Into which two ages do we divide prehistory?', 'The Stone Age and the Metal Age.'],
    ['u-kam', 'uvod', 'How do we divide the Stone Age?', 'The Old Stone Age is the Paleolithic. The New Stone Age is the Neolithic.'],
    ['u-kov', 'uvod', 'List the metal ages in order with their dates.', 'Copper Age (4th to 2nd millennium BC), Bronze Age (3rd millennium BC), Iron Age (1st millennium BC).'],
    ['u-zel', 'uvod', 'Into which two periods do we divide the Iron Age?', 'The Hallstatt period (older) and the La Tène period (younger).'],
    ['u-pis', 'uvod', 'What separates prehistory from history?', 'Writing.'],
    ['u-sta', 'uvod', 'When does Antiquity last?', 'From 3500 BC to 476.'],
    ['u-sre', 'uvod', 'When do the Middle Ages last?', 'From 476 to 1492.'],
    ['u-nov', 'uvod', 'When does the Modern Age last?', 'From 1492 to 1914.'],
    ['u-mod', 'uvod', 'When does the Contemporary Age begin?', 'In 1914, and it lasts until today.'],
    ['u-zap', 'uvod', 'List the periods of history in order.', 'Antiquity, the Middle Ages, the Modern Age, the Contemporary Age.'],

    ['v-vrs', 'viri', 'List the kinds of historical sources.', 'Oral, written, audiovisual and material sources.'],
    ['v-kus', 'viri', 'Who is a curator?', 'A guide through a museum.'],
    ['v-pis', 'viri', 'Where are written sources kept?', 'In archives, libraries and the national library.'],
    ['v-ust', 'viri', 'Where are oral sources preserved?', 'In folk tales and written-down personal experiences.'],
    ['v-zan', 'viri', 'Which sources are the least reliable?', 'Oral sources.'],
    ['v-avd', 'viri', 'Where are audiovisual sources kept?', 'In libraries and on the internet.'],

    ['pro-cas', 'clovek', 'When did Proconsul live?', 'About 25 to 14 million years ago.'],
    ['pro-telo', 'clovek', 'Describe the body and movement of Proconsul.', 'As big as a modern chimpanzee. It walked on all fours with its palms facing down. Its arms and wrists were extremely flexible, and its skull shows large eye sockets.'],
    ['pro-ime', 'clovek', 'Who was Proconsul named after?', 'After Consul, a famous chimpanzee.'],
    ['pro-oko', 'clovek', 'In what environment did Proconsul live?', 'In dense, humid rainforests.'],
    ['ram-mere', 'clovek', 'How big and how heavy was Ramapithecus?', 'About 1.2 m long, weighing between 20 and 40 kg.'],
    ['ram-lob', 'clovek', 'What is typical of the skull of Ramapithecus?', 'A short jaw, strong teeth, a strong bite.'],
    ['ram-oko', 'clovek', 'Where and how did Ramapithecus live?', 'In a warm tropical forest with a subtropical climate. It walked on the ground and lived in trees.'],
    ['avs-cas', 'clovek', 'When and where did Australopithecus live?', 'About 4.2 to 2 million years ago in eastern and southern Africa.'],
    ['avs-mozg', 'clovek', 'What was the brain of Australopithecus like?', 'Small, about 450 cm³ in some species.'],
    ['avs-telo', 'clovek', 'Describe the appearance and way of life of Australopithecus.', 'A somewhat ape-like face with a protruding jaw. Short legs and relatively long arms. It lived on the ground and in trees.'],
    ['avs-lucy', 'clovek', 'What is the famous specimen of Australopithecus?', 'Lucy.'],
    ['hab-ime', 'clovek', 'What does the name Homo habilis mean?', 'Handy man.'],
    ['hab-cas', 'clovek', 'When and where did Homo habilis live?', '2.4 to 1.4 million years ago in eastern and southern Africa.'],
    ['hab-telo', 'clovek', 'Describe the body of Homo habilis.', 'About 1 to 1.35 m tall, weighing about 32 kg. It walked on two legs. Its arms were still fairly long, and its fingers allowed a firm grip. Its foot already had an arch similar to that of modern humans.'],
    ['ere-ime', 'clovek', 'What does the name Homo erectus mean?', 'Upright man.'],
    ['ere-cas', 'clovek', 'When and where did Homo erectus live?', 'About 1.89 million to 110,000 years ago in Africa and Asia. The species existed for more than 1.5 million years.'],
    ['ere-telo', 'clovek', 'Describe the body and brain of Homo erectus.', 'Long legs and shorter arms, 145 to 185 cm tall. A brain of 550 to 1250 cm³.'],
    ['ere-ogenj', 'clovek', 'What do we know about Homo erectus and fire?', 'It was probably one of the first to control fire.'],
    ['ere-orod', 'clovek', 'What tools did Homo erectus make?', 'Acheulean hand axes, worked on both sides.'],
    ['hei-cas', 'clovek', 'When and where did Homo heidelbergensis live?', 'About 700,000 to 200,000 years ago, mainly in Africa and Europe.'],
    ['hei-telo', 'clovek', 'Describe the body of Homo heidelbergensis.', 'Tall and stocky. Men about 175 cm and 62 kg, women about 157 cm and 51 kg.'],
    ['hei-biv', 'clovek', 'How did Homo heidelbergensis live?', 'It probably worked together in groups and built very simple shelters.'],
    ['nea-cas', 'clovek', 'When and where did the Neanderthals live?', 'About 400,000 to 40,000 years ago in Europe and in southwestern and central Asia.'],
    ['nea-telo', 'clovek', 'Describe the body and brain of the Neanderthals.', 'A short, broad and very muscular body. A brain of 1200 to 1750 cm³.'],
    ['nea-nos', 'clovek', 'Why did Neanderthals have a very large nose?', 'It helped warm and moisten the air they breathed in.'],
    ['nea-skrb', 'clovek', 'What do we know about caring for others and burial among Neanderthals?', 'Injured individuals could survive for several years. There is evidence of deliberate burial.'],
    ['sap-cas', 'clovek', 'When and where did Homo sapiens sapiens appear?', 'About 300,000 years ago in Africa, and it lives on today.'],
    ['sap-telo', 'clovek', 'Describe the body of Homo sapiens sapiens.', '140 to 180 cm tall, weighing 55 to 90 kg. The skeleton is lighter and less robust.'],
    ['sap-pos', 'clovek', 'What is special about Homo sapiens sapiens?', 'It is the only human species alive today.'],
    ['c-zap', 'clovek', 'List the six stages of human evolution shown in the evolution diagram.', 'Australopithecus, Homo habilis, Homo erectus, Homo heidelbergensis, Neanderthal, Homo sapiens sapiens.'],

    ['k-kje', 'civ', 'Where did the first civilisations arise and what developed there?', 'Along great rivers, where irrigation developed.'],
    ['k-iri', 'civ', 'What is irrigation?', 'Supplying fields with water, for example through canals.'],
    ['k-egi', 'civ', 'Along which river did Egypt arise?', 'Along the Nile.'],
    ['k-mez', 'civ', 'Along which rivers did Mesopotamia arise?', 'Along the Euphrates and the Tigris.'],
    ['k-ind', 'civ', 'Along which river did the civilisation of India arise?', 'Along the Indus.'],
    ['k-kit', 'civ', 'Along which rivers did the civilisation of China arise?', 'Along the Huang He (Yellow River) and the Yangtze.'],
    ['k-pol', 'civ', 'What do the notes say about the development of farming?', 'The first permanent settlements arose in the Near East around 7000 BC. The houses were made of clay.'],
    ['k-ust', 'civ', 'What does the development of creativity include?', 'Technology, art, religion and writing.'],
  ].map(([id, t, q, a]) => ({ id, t, q, a }));

  /* ---------- questions ---------- */
  const Q = [];
  const mc = (c, q, right, wrong, ex) => Q.push({ k: 'mc', c, q, right, wrong, ex });
  const tf = (c, q, truth, ex) => Q.push({ k: 'tf', c, q, truth, ex });
  const inp = (c, q, accept, ex, opt) => Q.push({ k: 'inp', c, q, accept, ex, ...(opt || {}) });
  const ord = (c, q, items, ex) => Q.push({ k: 'ord', c, q, items, ex });
  const mat = (c, q, pairs, ex) => Q.push({ k: 'mat', c, q, pairs, ex });
  const srt = (c, q, bins, ex) => Q.push({ k: 'srt', c, q, bins, ex });

  /* I · Introduction */
  mc('u-def', 'History is', 'a humanities discipline that studies people from their beginnings up to today', ['a natural science that studies how the Earth formed', 'a discipline that studies only written sources', 'a discipline that studies only the time after writing was invented']);
  tf('u-def', 'History is a natural science.', false, 'History is a humanities discipline.');
  mc('u-praz', 'Which time span belongs to prehistory?', '3.5 million years ago to 3500 BC', ['3500 BC to 476', '7000 BC to 3500 BC', '3.5 million years ago to 476']);
  inp('u-praz', 'According to the notes, in which year BC does prehistory end?', ['3500'], 'Prehistory lasts from 3.5 million years ago to 3500 BC.', { num: true, show: '3500 BC' });
  tf('u-del', 'We divide prehistory into the Stone Age and the Metal Age.', true);
  srt('u-del', 'Sort each period into the right age.', { 'Stone Age': ['Paleolithic', 'Neolithic'], 'Metal Age': ['Copper Age', 'Bronze Age', 'Iron Age'] }, 'Stone Age: Paleolithic and Neolithic. Metal Age: Copper, Bronze and Iron Age.');
  ord('u-del', 'Order from oldest to youngest, as they follow each other in the notes.', ['Paleolithic', 'Neolithic', 'Copper Age', 'Bronze Age', 'Iron Age']);
  inp('u-kam', 'What is the scientific name for the Old Stone Age?', ['paleolithic', 'palaeolithic', 'the paleolithic'], 'The Old Stone Age is the Paleolithic.', { show: 'Paleolithic' });
  inp('u-kam', 'What is the scientific name for the New Stone Age?', ['neolithic', 'the neolithic'], 'The New Stone Age is the Neolithic.', { show: 'Neolithic' });
  mat('u-kam', 'Match the pairs.', [['Old Stone Age', 'Paleolithic'], ['New Stone Age', 'Neolithic'], ['older Iron Age', 'Hallstatt'], ['younger Iron Age', 'La Tène']]);
  mc('u-kam', 'What does the term Neolithic mean?', 'New Stone Age', ['Old Stone Age', 'New Metal Age', 'Middle Stone Age']);
  ord('u-kov', 'Order the metal ages as they appear in the notes.', ['Copper Age', 'Bronze Age', 'Iron Age']);
  mat('u-kov', 'Match each metal age with its dates from the notes.', [['Copper Age', '4th to 2nd millennium BC'], ['Bronze Age', '3rd millennium BC'], ['Iron Age', '1st millennium BC']]);
  mc('u-kov', 'Which metal age do the notes place in the 1st millennium BC?', 'the Iron Age', ['the Copper Age', 'the Bronze Age', 'the Stone Age']);
  mc('u-zel', 'What is the older Iron Age called?', 'Hallstatt', ['La Tène', 'Neolithic', 'Bronze']);
  tf('u-zel', 'The La Tène period is the older part of the Iron Age.', false, 'La Tène is the younger period, Hallstatt is the older one.');
  mc('u-pis', 'What marks the boundary between prehistory and history in the notes?', 'writing', ['fire', 'farming', 'iron']);
  tf('u-pis', 'The invention of writing ends prehistory and begins history.', true);
  mc('u-sta', 'Which period begins in 3500 BC?', 'Antiquity', ['the Middle Ages', 'the Modern Age', 'the Contemporary Age']);
  inp('u-sta', 'In which year does Antiquity end?', ['476'], 'Antiquity lasts from 3500 BC to 476.', { num: true });
  mc('u-sre', 'The Middle Ages last', 'from 476 to 1492', ['from 476 to 1914', 'from 3500 BC to 476', 'from 1492 to 1914']);
  inp('u-sre', 'In which year do the Middle Ages end?', ['1492'], 'The Middle Ages last from 476 to 1492.', { num: true });
  tf('u-nov', 'The Modern Age lasts from 1492 to 1914.', true);
  inp('u-nov', 'In which year does the Modern Age end?', ['1914'], 'The Modern Age lasts from 1492 to 1914.', { num: true });
  tf('u-mod', 'The Contemporary Age begins in 1492.', false, 'The Contemporary Age begins in 1914. The Modern Age begins in 1492.');
  inp('u-mod', 'In which year does the Contemporary Age begin?', ['1914'], 'The Contemporary Age lasts from 1914 until today.', { num: true });
  ord('u-zap', 'Order from oldest to youngest.', ['Prehistory', 'Antiquity', 'Middle Ages', 'Modern Age', 'Contemporary Age']);
  mat('u-zap', 'Match each period with its dates.', [['Antiquity', '3500 BC to 476'], ['Middle Ages', '476 to 1492'], ['Modern Age', '1492 to 1914'], ['Contemporary Age', 'from 1914']]);

  /* II · Sources */
  mc('v-vrs', 'Which of these is NOT a kind of historical source listed in the notes?', 'experimental sources', ['oral sources', 'material sources', 'audiovisual sources'], 'The notes list oral, written, audiovisual and material sources.');
  mc('v-vrs', 'How many kinds of historical sources do the notes list?', 'four', ['two', 'three', 'five'], 'Oral, written, audiovisual and material.');
  inp('v-kus', 'What do we call a guide through a museum?', ['curator', 'a curator', 'museum curator', 'the curator'], 'A curator is a guide through a museum.', { show: 'curator' });
  mc('v-kus', 'A curator is', 'a guide through a museum', ['the head of an archive', 'a person who records oral sources', 'a librarian at the national library']);
  mc('v-pis', 'Where are written sources kept?', 'in archives, libraries and the national library', ['in folk tales', 'only on the internet', 'in written-down personal experiences']);
  tf('v-pis', 'The national library keeps written sources.', true, 'Written sources are kept in archives, libraries and the national library.');
  mc('v-pis', 'The original notes name NUK as a keeper of written sources. What is NUK?', 'the National and University Library in Ljubljana', ['a national office for culture', 'a national institute of curators', 'a national art library'], 'NUK (Narodna in univerzitetna knjižnica) is the National and University Library of Slovenia in Ljubljana.');
  Q[Q.length - 1].extra = true;
  tf('v-ust', 'Oral sources are preserved in folk tales and written-down personal experiences.', true);
  inp('v-ust', 'Which kind of source is a folk tale?', ['oral', 'oral source', 'oral sources', 'an oral source'], 'Oral sources are preserved in folk tales and written-down personal experiences.', { show: 'oral sources' });
  mc('v-zan', 'According to the notes, which sources are the least reliable?', 'oral', ['written', 'audiovisual', 'material']);
  tf('v-zan', 'Written sources are the least reliable.', false, 'Oral sources are the least reliable.');
  mc('v-avd', 'According to the notes, where are audiovisual sources kept?', 'in libraries and on the internet', ['in archives and the national library', 'in folk tales', 'in written-down personal experiences']);
  srt('v-avd', 'Sort each place where sources are kept.', { 'Written sources': ['archive', 'national library'], 'Oral sources': ['folk tales', 'written-down experiences'], 'Audiovisual sources': ['internet'] }, 'Written: archives, libraries, the national library. Oral: folk tales, written-down experiences. Audiovisual: libraries, the internet.');

  /* III · Human evolution */
  mc('pro-cas', 'When did Proconsul live?', 'about 25 to 14 million years ago', ['about 4.2 to 2 million years ago', '2.4 to 1.4 million years ago', 'about 700,000 to 200,000 years ago']);
  tf('pro-telo', 'Proconsul walked on two legs.', false, 'It walked on all fours with its palms facing down.');
  tf('pro-telo', 'Proconsul was as big as a modern chimpanzee.', true);
  mc('pro-telo', 'What does the skull of Proconsul tell us about its sight?', 'it shows large eye sockets', ['it shows very small eyes', 'it shows eyes on the sides of the head', 'it tells us nothing about sight']);
  mc('pro-ime', 'Who was Proconsul named after?', 'Consul, a famous chimpanzee', ['a Roman consul', 'a site in Africa', 'the researcher who discovered it']);
  mc('pro-oko', 'In what environment did Proconsul live?', 'in dense, humid rainforests', ['in a dry savanna', 'in a cold tundra', 'along great rivers']);
  mc('ram-mere', 'How long was Ramapithecus?', 'about 1.2 m', ['about 0.5 m', 'about 1.75 m', 'about 2 m']);
  mc('ram-mere', 'How much did Ramapithecus weigh?', 'between 20 and 40 kg', ['between 55 and 90 kg', 'about 62 kg', 'between 5 and 10 kg']);
  mc('ram-lob', 'What is typical of the skull of Ramapithecus?', 'a short jaw and strong teeth', ['a protruding jaw', 'a very large nose', 'large eye sockets'], 'A protruding jaw is typical of Australopithecus, a large nose of the Neanderthals, large eye sockets of Proconsul.');
  tf('ram-oko', 'Ramapithecus lived in a warm tropical forest.', true);
  mc('ram-oko', 'How did Ramapithecus move?', 'it walked on the ground and lived in trees', ['only through the trees', 'upright on two legs', 'on all fours with its palms facing down']);
  mc('avs-cas', 'When did Australopithecus live?', 'about 4.2 to 2 million years ago', ['about 25 to 14 million years ago', '2.4 to 1.4 million years ago', 'about 400,000 to 40,000 years ago']);
  mc('avs-cas', 'Where did Australopithecus live?', 'in eastern and southern Africa', ['in Europe and Asia', 'in northern Africa', 'in southwestern Asia']);
  mc('avs-mozg', 'What was the brain volume of Australopithecus?', 'about 450 cm³', ['550 to 1250 cm³', '1200 to 1750 cm³', 'about 900 cm³']);
  tf('avs-telo', 'Australopithecus had long legs and short arms.', false, 'It had short legs and relatively long arms.');
  mc('avs-telo', 'Where did Australopithecus live?', 'on the ground and in trees', ['only on the ground', 'only in trees', 'in simple shelters']);
  inp('avs-lucy', 'What is the name of the famous Australopithecus specimen?', ['lucy'], 'The famous specimen is Lucy.', { show: 'Lucy' });
  inp('hab-ime', 'What is the English meaning of Homo habilis?', ['handy man', 'handyman', 'handy', 'the handy man'], 'Homo habilis means handy man.', { show: 'handy man' });
  mc('hab-cas', 'When did Homo habilis live?', '2.4 to 1.4 million years ago', ['about 4.2 to 2 million years ago', 'about 1.89 million to 110,000 years ago', 'about 700,000 to 200,000 years ago']);
  mc('hab-telo', 'How tall was Homo habilis?', 'about 1 to 1.35 m', ['145 to 185 cm', 'about 175 cm', '140 to 180 cm']);
  mc('hab-telo', 'How much did Homo habilis weigh?', 'about 32 kg', ['about 62 kg', '55 to 90 kg', 'about 51 kg']);
  tf('hab-telo', 'The foot of Homo habilis already had an arch similar to that of modern humans.', true);
  tf('hab-telo', 'Homo habilis walked on two legs.', true);
  inp('ere-ime', 'What is the English meaning of Homo erectus?', ['upright man', 'upright', 'the upright man'], 'Homo erectus means upright man.', { show: 'upright man' });
  mc('ere-cas', 'When did Homo erectus live?', 'about 1.89 million to 110,000 years ago', ['2.4 to 1.4 million years ago', 'about 400,000 to 40,000 years ago', 'about 300,000 years ago to today']);
  tf('ere-cas', 'Homo erectus lived only in Europe.', false, 'It lived in Africa and Asia.');
  tf('ere-cas', 'The species Homo erectus existed for more than 1.5 million years.', true);
  mc('ere-telo', 'What was the brain volume of Homo erectus?', '550 to 1250 cm³', ['about 450 cm³', '1200 to 1750 cm³', '100 to 300 cm³']);
  mc('ere-telo', 'How tall was Homo erectus?', '145 to 185 cm', ['about 1 to 1.35 m', 'about 1.2 m', 'about 157 cm']);
  mc('ere-ogenj', 'Who was probably one of the first to control fire?', 'Homo erectus', ['Homo habilis', 'Australopithecus', 'Proconsul']);
  mc('ere-orod', 'What tools did Homo erectus make?', 'Acheulean hand axes, worked on both sides', ['copper axes', 'iron spears', 'bronze knives']);
  mc('hei-cas', 'When did Homo heidelbergensis live?', 'about 700,000 to 200,000 years ago', ['about 400,000 to 40,000 years ago', '2.4 to 1.4 million years ago', 'about 25 to 14 million years ago']);
  mc('hei-cas', 'Where did Homo heidelbergensis mainly live?', 'in Africa and Europe', ['in Africa and Asia', 'in Asia and Australia', 'only in eastern and southern Africa']);
  mc('hei-telo', 'What was the body of Homo heidelbergensis like?', 'tall and stocky', ['short, broad and very muscular', 'lighter and less robust', 'short legs and long arms'], 'A short, broad body belonged to the Neanderthals, a lighter skeleton to Homo sapiens, short legs to Australopithecus.');
  mat('hei-telo', 'Match the facts about Homo heidelbergensis.', [['height of men', 'about 175 cm'], ['height of women', 'about 157 cm'], ['weight of men', 'about 62 kg'], ['weight of women', 'about 51 kg']]);
  mc('hei-biv', 'What did Homo heidelbergensis build?', 'very simple shelters', ['clay houses', 'stone fortresses', 'irrigation canals']);
  tf('hei-biv', 'Homo heidelbergensis probably worked together in groups.', true);
  mc('nea-cas', 'When did the Neanderthals live?', 'about 400,000 to 40,000 years ago', ['about 700,000 to 200,000 years ago', 'about 1.89 million to 110,000 years ago', 'about 300,000 years ago to today']);
  mc('nea-cas', 'Where did the Neanderthals live?', 'in Europe and in southwestern and central Asia', ['in eastern and southern Africa', 'in Africa and Asia', 'only in Europe']);
  mc('nea-telo', 'What was the body of a Neanderthal like?', 'short, broad and very muscular', ['tall and stocky', 'lighter and less robust', 'tall and slim']);
  mc('nea-telo', 'What was the brain volume of the Neanderthals?', '1200 to 1750 cm³', ['550 to 1250 cm³', 'about 450 cm³', '300 to 600 cm³']);
  mc('nea-nos', 'What was the very large nose of the Neanderthals for?', 'warming and moistening the air they breathed in', ['a better sense of smell when hunting', 'protecting the eyes from the sun', 'louder calls']);
  tf('nea-skrb', 'There is evidence of deliberate burial among Neanderthals.', true);
  mc('nea-skrb', 'What shows that Neanderthals cared for others?', 'injured individuals could survive for several years', ['they built clay houses', 'they made Acheulean axes', 'they lived in humid rainforests']);
  mc('sap-cas', 'Since when has Homo sapiens sapiens lived?', 'from about 300,000 years ago to today', ['from about 40,000 years ago to today', 'from about 1.89 million years ago to today', 'from about 700,000 years ago to today']);
  inp('sap-cas', 'On which continent did Homo sapiens sapiens originate?', ['africa', 'in africa'], 'It originated in Africa.', { show: 'Africa' });
  mc('sap-telo', 'What is the skeleton of Homo sapiens sapiens like?', 'lighter and less robust', ['tall and stocky', 'short and very muscular', 'heavier and more robust']);
  mc('sap-telo', 'According to the notes, how tall is Homo sapiens sapiens?', '140 to 180 cm', ['145 to 185 cm', 'about 1 to 1.35 m', 'about 175 cm']);
  tf('sap-pos', 'Homo sapiens sapiens is the only human species alive today.', true);
  ord('c-zap', 'Order the stages as numbered in the evolution diagram, from 1 to 6.', ['Australopithecus', 'Homo habilis', 'Homo erectus', 'Homo heidelbergensis', 'Neanderthal', 'Homo sapiens sapiens']);
  mat('c-zap', 'Match each species with its feature.', [['Australopithecus', 'the Lucy specimen'], ['Homo habilis', 'arched foot'], ['Homo erectus', 'Acheulean hand axes'], ['Neanderthal', 'very large nose']]);
  mat('c-zap', 'Match each species with when it lived.', [['Australopithecus', '4.2 to 2 million years ago'], ['Homo habilis', '2.4 to 1.4 million years ago'], ['Homo heidelbergensis', '700,000 to 200,000 years ago'], ['Neanderthal', '400,000 to 40,000 years ago']]);
  mat('c-zap', 'Match each name with its meaning or origin.', [['Homo habilis', 'handy man'], ['Homo erectus', 'upright man'], ['Proconsul', 'Consul the chimpanzee']]);
  mc('c-zap', 'According to the notes, who had the largest brain?', 'the Neanderthals', ['Homo erectus', 'Australopithecus', 'Homo habilis'], 'Neanderthal: 1200 to 1750 cm³. Homo erectus: 550 to 1250 cm³. Australopithecus: about 450 cm³.');

  /* IV · First civilisations */
  mc('k-kje', 'Where did the first civilisations arise?', 'along great rivers', ['on sea coasts', 'in the mountains', 'in desert oases']);
  tf('k-kje', 'Irrigation developed along great rivers.', true);
  mc('k-kje', 'What developed along great rivers?', 'irrigation', ['mining', 'seafaring', 'nomadic herding']);
  inp('k-iri', 'What do we call supplying fields with water through canals?', ['irrigation'], 'Supplying fields with water through canals is irrigation.', { show: 'irrigation' });
  mc('k-iri', 'Irrigation is', 'supplying fields with water', ['writing', 'farming', 'building settlements']);
  mat('k-egi', 'Match each civilisation with its river.', [['Egypt', 'Nile'], ['Mesopotamia', 'Euphrates and Tigris'], ['India', 'Indus'], ['China', 'Huang He and Yangtze']]);
  mc('k-egi', 'Along which river did Egypt arise?', 'along the Nile', ['along the Indus', 'along the Tigris', 'along the Euphrates']);
  mc('k-mez', 'Along which rivers did Mesopotamia arise?', 'along the Euphrates and the Tigris', ['along the Nile and the Indus', 'along the Huang He and the Yangtze', 'along the Indus and the Tigris']);
  tf('k-mez', 'Mesopotamia arose along the Nile.', false, 'Mesopotamia arose along the Euphrates and the Tigris. Egypt arose along the Nile.');
  mc('k-ind', 'Along which river did the civilisation of India arise?', 'along the Indus', ['along the Nile', 'along the Yangtze', 'along the Euphrates']);
  mc('k-kit', 'Which civilisation arose along the Huang He and the Yangtze?', 'China', ['India', 'Mesopotamia', 'Egypt']);
  srt('k-kit', 'Sort the rivers by civilisation.', { 'Mesopotamia': ['Euphrates', 'Tigris'], 'China': ['Huang He', 'Yangtze'], 'Egypt': ['Nile'] });
  mc('k-pol', 'Where did the first permanent settlements arise?', 'in the Near East', ['in central Europe', 'in southern Africa', 'in eastern Asia']);
  inp('k-pol', 'In which year BC do the notes place the first permanent settlements?', ['7000'], 'The first permanent settlements in the Near East: 7000 BC.', { num: true, show: '7000 BC' });
  mc('k-pol', 'What were the houses in the first permanent settlements made of?', 'clay', ['stone', 'wood on stilts', 'fired brick']);
  tf('k-ust', 'The notes count technology, art, religion and writing as part of the development of creativity.', true);
  mc('k-ust', 'What do the notes NOT include in the development of creativity?', 'irrigation', ['technology', 'art', 'religion'], 'The development of creativity: technology, art, religion, writing.');

  Q.forEach((q, i) => { q.id = 'q' + i; });

  /* ---------- time column (top to bottom: today towards the past) ---------- */
  const column = [
    { id: 'moderna', era: 'z', name: 'Contemporary Age', span: 'from 1914', top: 'today', text: 'The latest period of history. It lasts from 1914 until today.', add: 'The First World War began in 1914.' },
    { id: 'novi', era: 'z', name: 'Modern Age', span: '1492 to 1914', top: '1914', text: 'It lasts from 1492 to 1914.', add: 'In 1492 Columbus sailed to the Americas.' },
    { id: 'srednji', era: 'z', name: 'Middle Ages', span: '476 to 1492', top: '1492', text: 'They last from 476 to 1492.', add: 'In 476 the Western Roman Empire fell.' },
    { id: 'stari', era: 'z', name: 'Antiquity', span: '3500 BC to 476', top: '476', text: 'The first period of history. It begins with writing around 3500 BC and lasts until 476.' },
    { vein: true, name: 'Writing', top: '3500 BC', text: 'The boundary between prehistory and history.' },
    { id: 'zelezna', era: 'p', grp: 'Metal Age', name: 'Iron Age', span: '1st millennium BC', text: 'The youngest metal age. It is divided into two periods.', subs: [['La Tène period', 'younger'], ['Hallstatt period', 'older']] },
    { id: 'bronasta', era: 'p', grp: 'Metal Age', name: 'Bronze Age', span: '3rd millennium BC', text: 'The second metal age in the notes.' },
    { id: 'bakrena', era: 'p', grp: 'Metal Age', name: 'Copper Age', span: '4th to 2nd millennium BC', text: 'The first metal age.' },
    { id: 'mkd', era: 'p', grp: 'Stone Age', name: 'New Stone Age', alt: 'Neolithic', short: 'Neolithic', text: 'Also called the Neolithic.' },
    { id: 'skd', era: 'p', grp: 'Stone Age', name: 'Old Stone Age', alt: 'Paleolithic', short: 'Paleolithic', text: 'Also called the Paleolithic. Prehistory reaches back 3.5 million years.', bottom: '3.5 million years ago' },
  ];

  /* ---------- historical sources ---------- */
  const sources = [
    { id: 'ustni', name: 'Oral sources', tag: 'least reliable', keep: ['folk tales', 'written-down personal experiences'] },
    { id: 'pisni', name: 'Written sources', keep: ['archives', 'libraries', 'the national library'] },
    { id: 'avdio', name: 'Audiovisual sources', keep: ['libraries', 'the internet'] },
    { id: 'mat', name: 'Material sources', keep: [], none: 'The notes do not say where they are kept.', add: 'Material sources are kept in museums. A curator guides visitors through the museum.' },
  ];

  /* ---------- human evolution ---------- */
  const species = [
    { id: 'pro', name: 'Proconsul', t: [25e6, 14e6], tl: '25 to 14 million years ago',
      g: { h: 50, lean: 78, leg: .44, arm: .5, w: 4.4, quad: true },
      facts: [['Size', 'as big as a modern chimpanzee'], ['Time', 'about 25 to 14 million years ago'], ['Movement', 'on all fours, with palms facing down'], ['Arms and wrists', 'extremely flexible'], ['Sight', 'the skull shows large eye sockets'], ['Named', 'after Consul, a famous chimpanzee'], ['Environment', 'dense, humid rainforests']] },
    { id: 'ram', name: 'Ramapithecus', tl: null,
      g: { h: 62, lean: 46, leg: .4, arm: .5, w: 4.2, up: true },
      facts: [['Size', 'about 1.2 m long'], ['Weight', 'between 20 and 40 kg'], ['Skull', 'short jaw, strong teeth, strong bite'], ['Environment', 'warm tropical forest, subtropical climate'], ['Movement', 'walked on the ground, lived in trees']] },
    { id: 'avs', n: 1, name: 'Australopithecus', t: [4.2e6, 2e6], tl: '4.2 to 2 million years ago', brain: [450, 450], bl: 'about 450 cm³',
      g: { h: 66, lean: 24, leg: .4, arm: .5, w: 4.2 },
      facts: [['Time', 'about 4.2 to 2 million years ago'], ['Place', 'eastern and southern Africa'], ['Brain', 'small, about 450 cm³ in some species', 'The original notes write the unit as cm². Volume is measured in cm³.'], ['Face', 'somewhat ape-like, with a protruding jaw'], ['Habitat', 'on the ground and in trees'], ['Body', 'short legs and relatively long arms'], ['Famous specimen', 'Lucy']] },
    { id: 'hab', n: 2, name: 'Homo habilis', sl: 'handy man', t: [2.4e6, 1.4e6], tl: '2.4 to 1.4 million years ago',
      g: { h: 70, lean: 17, leg: .43, arm: .47, w: 4.2, prop: 'stone' },
      facts: [['Time', '2.4 to 1.4 million years ago'], ['Place', 'eastern and southern Africa'], ['Height', 'about 1 to 1.35 m'], ['Walking', 'on two legs'], ['Arms', 'still fairly long, fingers allowed a firm grip'], ['Foot', 'already arched, similar to modern humans'], ['Weight', 'about 32 kg']] },
    { id: 'ere', n: 3, name: 'Homo erectus', sl: 'upright man', t: [1.89e6, 110e3], tl: '1.89 million to 110,000 years ago', brain: [550, 1250], bl: '550 to 1250 cm³',
      g: { h: 86, lean: 5, leg: .5, arm: .38, w: 4.4, prop: 'fire' },
      facts: [['Time', 'about 1.89 million to 110,000 years ago'], ['Place', 'Africa and Asia'], ['Brain', '550 to 1250 cm³'], ['Body', 'long legs and shorter arms, 145 to 185 cm tall'], ['Fire', 'probably one of the first to control fire'], ['Fun fact', 'the species existed for more than 1.5 million years'], ['Tools', 'Acheulean hand axes, worked on both sides']] },
    { id: 'hei', n: 4, name: 'Homo heidelbergensis', t: [700e3, 200e3], tl: '700,000 to 200,000 years ago',
      g: { h: 90, lean: 3, leg: .49, arm: .39, w: 5.4, prop: 'spear' },
      facts: [['Time', 'about 700,000 to 200,000 years ago'], ['Place', 'mainly Africa and Europe'], ['Body', 'tall and stocky'], ['Cooperation', 'probably worked together in groups'], ['Weight', 'men about 62 kg, women about 51 kg'], ['Height', 'men about 175 cm, women about 157 cm'], ['Shelter', 'built very simple shelters']] },
    { id: 'nea', n: 5, name: 'Neanderthal', t: [400e3, 40e3], tl: '400,000 to 40,000 years ago', brain: [1200, 1750], bl: '1200 to 1750 cm³',
      g: { h: 80, lean: 5, leg: .46, arm: .4, w: 6.6 },
      facts: [['Time', 'about 400,000 to 40,000 years ago'], ['Place', 'Europe, southwestern and central Asia'], ['Brain', '1200 to 1750 cm³', 'The original notes write the unit as cm².'], ['Body', 'short, broad and very muscular'], ['Nose', 'very large, helped warm and moisten the air breathed in'], ['Caring for others', 'injured individuals could survive for several years'], ['Burial', 'evidence of deliberately burying others']] },
    { id: 'sap', n: 6, name: 'Homo sapiens sapiens', t: [300e3, 0], tl: '300,000 years ago to today', brain: [1300, 1300], bl: '1300 cm³', bnote: 'incomplete record',
      g: { h: 88, lean: 0, leg: .5, arm: .38, w: 3.8 },
      facts: [['Time', 'about 300,000 years ago to today'], ['Origin', 'in Africa'], ['Height', '140 to 180 cm'], ['Weight', '55 to 90 kg'], ['Brain', '1300 cm³', 'The original notes say “1300 to 330 cm²”. The second number is incomplete, so only the first one is used here.'], ['Skeleton', 'lighter and less robust'], ['Special', 'the only human species alive today']] },
  ];

  /* ---------- first civilisations ---------- */
  const civs = [
    { id: 'egi', name: 'Egypt', river: 'along the Nile',
      r: ['M62 146 C48 122 76 100 60 78 S50 46 60 32', 'M60 32 L44 10', 'M60 32 L60 8', 'M60 32 L77 11'],
      c: ['M58 112 H30', 'M67 96 H94', 'M56 66 H28', 'M57 48 H88'] },
    { id: 'mez', name: 'Mesopotamia', river: 'along the Euphrates and the Tigris',
      r: ['M16 12 C26 52 44 84 80 116', 'M56 8 C66 40 86 70 82 114', 'M81 115 L98 144'],
      c: ['M34 60 H60', 'M50 86 H78', 'M74 54 H100', 'M28 36 H8'] },
    { id: 'ind', name: 'India', river: 'along the Indus',
      r: ['M94 10 C82 40 60 58 52 90 S36 126 28 144', 'M110 44 C92 52 76 60 62 72', 'M106 72 C90 76 72 82 55 88'],
      c: ['M48 104 H20', 'M44 118 H72', 'M38 132 H12'] },
    { id: 'kit', name: 'China', river: 'along the Huang He and the Yangtze',
      r: ['M6 56 C22 20 46 18 52 46 S78 64 114 40', 'M6 104 C30 124 54 96 76 110 S102 118 114 98'],
      c: ['M30 30 V8', 'M70 56 V78', 'M40 110 V134', 'M92 114 V136'] },
  ];

  const files = [
    'History_01_Introduction.md', 'History_02_Sources.md',
    'History_03_Human_evolution.md', 'History_04_First_civilisations.md',
  ];

  return { topics, cards, questions: Q, column, sources, species, civs, files };
})();
