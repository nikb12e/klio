# Changelog

The full history is also in the game: Menu → Versions.

## 3.20.0 · Open source edition

Brings the open source edition up to the hosted Klio 3.20.

* **Daily practice opens new ages**: one round of 12 tasks a day, two or three practice days per age, streaks with +1 knowledge per day (up to +7) and a streak shield every 7 days.
* **Knowledge is the fuel**: no more forced questions; buildings, upgrades, towns, the army and the council cost knowledge that you earn only by learning. The harvest grows from 60% to 120% with the day's correct answers, and buildings whose concept is due for review work at half power.
* **Optional AI tasks with your own key** (OpenRouter, Anthropic or OpenAI), sent straight from the browser to the provider, at most 40 small requests a day.
* **New task types**: complete the sentence, spot the odd one out and timeline placement; daily challenge, Memory and expeditions to dig sites.
* **Towns**: found towns on any explored tile far enough from other towns and grow them through five levels, with houses in rows along streets, squares, gardens, fields and walls. Houses sit firmly on slopes with deep foundations and terraces.
* **A large continent** with four rivers (`?mock=8`) and simulated clans that run in the browser.
* **Graphics**: custom ray traced terrain and contact shadows with one bounce of global illumination, GPU grass with up to 78,400 tufts, water reflections, aerial perspective, leaf clump tree crowns, new houses for every age, a new museum, Tower of Time and irrigation canal, realistic people with skeletons and clothing by age, deer and sheep herds.
* **Interface**: keyboard answers (1 to 4, A to D, Enter), world map, menu tiles that wrap long English words, a Reset tile that asks twice.
* Source comments were removed from this edition; every file starts with a short English description, and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the modules.

### Hosted versions 3.8 to 3.20 in short

* **3.20** English version and automatic language choice.
* **3.19** Buildings firmly on the ground, more task types and a streak shield.
* **3.18** Daily practice opens new ages, AI tasks.
* **3.17** App review, new landmark buildings and animals.
* **3.16** Calmer rivers and more natural colours.
* **3.15** Dense grass on the graphics card.
* **3.14** Forests and tree crowns.
* **3.13** Custom ray tracing and towns anywhere.
* **3.12** Houses in rows, town spacing, people's paths, reflections and atmosphere.
* **3.11** Learning without interruptions and new town graphics.
* **3.10** Towns and realistic people.
* **3.9.x** New models, animals, flowing rivers, keyboard answers, world map, faster large world on phones.
* **3.8** Shared worlds, a huge map and new challenges.

## 3.7.1 · Open source edition

* English interface and study material.
* Runs entirely in the browser: no accounts, no server, no API keys. Progress is saved in `localStorage`.
* Single player with rival peoples; the shared island and the cloud leaderboard of the hosted version are not included.
* Scouts can explore any tile in the fog, with no distance limit.
* Fix: older saves without a recorded capital no longer fail to start when the rivals are created.
* Fix: the names in the Chronicle's stature line-up no longer overlap.

## Earlier versions

* **3.7** App icon, a loading screen that reviews concepts while it loads, names for the rival peoples.
* **3.6** The interface and colour grading change with the age, light dust, ambient occlusion on the high tier.
* **3.5** Rival peoples, scouts, warriors, battles and defence decided by knowledge, knowledge contests, a leaderboard, replacing buildings, historically accurate scenes.
* **3.4** Building upgrades, settlements, buildings in the style of your civilisation, a new menu, quick challenge, timeline drill, museum of finds, daily quests.
* **3.3** Buildings evolve with the ages, a close button in every practice round.
* **3.2** Game-style bottom bar, 12 generated concepts and 47 generated questions, better people.
* **3.1** The capital grows through eight stages, research like in Civilization, golden age, four graphics tiers.
* **3.0** FSRS 5, the relearning round, a new economy, the knowledge tree, the Chronicle, the strategy game interface.
* **2.x** Klio becomes a 3D strategy game with photoscanned terrain and models.
* **1.x** The original flashcard app.
