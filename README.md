# ASHFALL ISLE — Survive the Volcano (6 resources, 8 crafts, 3 night threats, 6 quests)

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/wintiap371-oss/ashfall-isle-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/wintiap371-oss/ashfall-isle-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete 2D top-down survival game. You are a castaway on a small volcanic
island covered in falling ash. Gather by day, craft what you need, and hold
the fire through the night — when the Ash Wraiths, Ember Bats and Cinder
Wolves rise from the fog. Survive 3 nights to win.

## How to play

- **Move:** WASD / arrow keys. **Attack:** mouse click or Space (torch swing,
  or spear thrust once crafted). **Gather:** E next to a tree, rock, bush,
  grass tuft, flint boulder or herb plant.
- **Craft:** press 1–8 or click a recipe in the craft panel (C to open it).
- **Eat:** F eats a berry (+25 hunger), G eats Berry Stew (+50), H uses a
  Bandage (+30 health). **Restart:** R. **Mute:** M. **Pause:** P / Esc.

## The island

- **6 resources:** Wood (trees), Stone (rocks), Berry (bushes), Fiber (grass),
  Flint (boulders), Herbs (glowing plants, brightest at night). Nodes regrow.
- **8 crafts:** Campfire, Shelter, Torch, Spear, Wooden Wall, Berry Stew,
  Bandage, Big Torch. Firelight keeps wraiths and wolves out; walls block
  them; a big torch slows every foe that comes close.
- **3 night threats:** Ash Wraith (slow, tough), Ember Bat (fast, flying,
  swoops), Cinder Wolf (fast, charges, from night 2). Each drops a resource.
- **6 quests** with rewards, tracked in the quest log: light the first fire,
  gather 20 wood, craft a spear, defeat 5 wraiths, end a night sheltered,
  survive 3 nights.
- **Day/night:** one day is 120 seconds (75s day, 45s night). Hunger drains
  faster at night; health regrows when fed, faster near a shelter or fire.

## Tech

Static files under `game/` — no build step, no network requests, all art and
sound made in code (canvas drawing + WebAudio). Open `game/index.html` in a
desktop browser, or serve the folder with any static server.

Made for the make.fun Best Survival Game bounty. All names, art and sounds
are original.

## Screenshots

The four images in `screenshots/` are real renders of this game running in
a browser (not concept art): morning gathering by the campfire, the night
attack, the craft menu with a full pack, and a spear fight with a Cinder
Wolf. They are staged with the game's own `?shot=1..4` mode, which freezes
a deterministic scene for the camera.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dc3e4kts&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
