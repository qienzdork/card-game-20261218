[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/qienzdork/card-game-20261218/rank.svg)](https://make.fun/c/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/qienzdork/card-game-20261218/reward.svg)](https://make.fun/c/best-card-game-20261218-0000)

# 🏮 Tidebound — Duel of the Four Lanterns

An original open-hand card duel against **The Warden**, keeper of the Drowned
Bell. Both keepers start at ❤ 30 life. Spend ⚡ energy to play strikes, wards,
mends, surges and hexes from four lantern suits — ◆ Ember, ● Tide, ▲ Gale,
✦ Stone — each told apart by colour and shape. The Warden's hand is face-up:
read its big strike coming and ward before it lands.

Two combos decide every duel:

- **Resonance +3** — play two cards of the same suit in one turn; the second
  hits, shields or heals for 3 more.
- **Counter-suit +2** — ◆ Ember ▸ ▲ Gale ▸ ✦ Stone ▸ ● Tide ▸ ◆ Ember.
  Strike with a suit that counters the Warden's last-played suit for +2.

Shield absorbs damage, then fades by half each round. Hexes steal the foe's
next-turn energy. First keeper to fall to 0 life loses their lantern to the tide.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server, e.g. `node serve.ts`). No network, no build step, no dependencies.

- **Mouse:** click a card to lift and preview it, click again to play it;
  **End Turn** hands over to the Warden.
- **Keyboard:** `1`–`6` select/play a card, `Enter`/`Space` end turn,
  `R` restart, `H` rules.

## Layout

- `game/index.html` + `game/style.css` — the lantern-lit table
- `game/src/cards.js` — the four suits and the 24-card catalogue
- `game/src/engine.js` — duel state, Resonance/counter rules, Warden AI
- `game/src/render.js` — hero bars, hands, overlays, floating numbers
- `game/src/sound.js` — WebAudio synth effects (no audio files)
- `game/src/main.js` — input, turn flow, screenshot scenes (`?shot=…`)
- `main.ts` — hands in `game/`, `screenshots/` and `dossier.json`
- `screenshots/` — title, mid-duel table, victory and defeat renders

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
