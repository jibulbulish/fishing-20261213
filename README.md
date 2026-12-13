# Lanternmere — The Dusk Catch

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jibulbulish/fishing-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jibulbulish/fishing-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete, original fishing game for desktop Chrome: one lake, three spots
(Reed Shallows, Lantern Pier, The Deep Hollow), eight species that feed at
their own depths and hours, and one long day from dawn to dusk. Cast where
they feed, with the bait they love; read the nibbles, strike on the plunge,
then reel against runs without snapping the line. Every catch is weighed,
valued and written into the day's log; coins buy better rods, stronger line
and new baits in the Lantern Shop. At dusk the log shows what the day was
worth — and tomorrow you fish again, better equipped.

Static files under `game/`, no build step, no network request, no assets:
every fish, lantern and ripple is drawn in code, every sound synthesised.

Play it locally:

```sh
node serve.ts   # then open http://localhost:8080
```

Controls: hold/release **Space** or mouse to cast, **W/S** or wheel for lure
depth, **Space** on the plunge to hook, hold to reel (ease off on runs),
**A/D** to lean, **1/2/3** spots, **Q** bait, **L** catch log, **B** shop,
**M** mute, **P** pause.

Hand in / verify the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entry for the [make.fun competition](https://make.fun/bounty/best-fishing-game-20261213-1200).
Licensed under the MIT License; see [LICENSE](LICENSE).
