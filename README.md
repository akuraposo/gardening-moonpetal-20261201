# Moonpetal Garden 🌙

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/akuraposo/gardening-moonpetal-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/akuraposo/gardening-moonpetal-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A magical moonlit gardening game for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). Tend rare glowing flowers — **Moonpetal**, **Emberbloom** and **Frostfern** — in a night garden where the moon itself decides your fortune.

## How to play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Plant** seeds in the 12 beds (click a seed card, then a bed — keys `1`–`4` switch tools).
- **Water** with the watering can, which holds precious **moondew** (key `2`). Dry soil stalls growth; two dry days wither a plant.
- **Harvest** glowing blooms (key `3`) and sell the basket for a bulk bonus.
- **Watch the moon**: growth is 2× and harvests pay 1.5× under the **Full Moon**. Plant slow, rare Moonpetal early so it peaks at full moon, or plant fast Frostfern for quick coins now — the real choice every season.
- **Shoo the fairies**: naughty fairies sneak in and steal fairy dust overnight. Click them!
- **End the day** (`N`) to grow your crops, collect morning dew, and advance the season calendar. Meet the season coin goal to keep your garden thriving.

## The garden

- 3 original crops with 5 growth stages each (seed → sprout → bud → bloom → glowing bloom), all art drawn in code — no image files.
- 8-phase moon cycle and 4-season calendar, each season favouring a different crop.
- Moondew & fairy-dust economy, a seed shop, a harvest basket, and season goals that grow each season.
- Original WebAudio synth sounds (plant pluck, water droplet, harvest chime, fairy sparkle) — no audio files, `M` to mute.

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | Page + canvas shell |
| `game/src/1-model.js` | State, crops, seasons, moon phases |
| `game/src/2-crops.js` | Plant / water / grow / harvest / pests / days |
| `game/src/3-moon.js` | Moon & season calendar, planting advice |
| `game/src/4-audio.js` | WebAudio synth sounds |
| `game/src/5-render.js` | All canvas drawing (garden, plants, HUD, hand tool) |
| `game/src/6-input.js` | Mouse + keyboard |
| `game/src/7-main.js` | Boot, game loop, `?shot=` screenshot states |

Screenshots are deterministic renders of the game itself: `?shot=start` (title), `?shot=play` (full-moon night garden), `?shot=over` (season results).

## License

MIT — see [LICENSE](LICENSE).
