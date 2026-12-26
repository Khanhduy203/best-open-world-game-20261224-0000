# Lanternroad: Courier of the Ember Isles — Open-World Isometric Delivery Adventure with Hot-Air Balloon, Sailboats, Pet Fox, Market Towns, Live A* Routes, Scooter & 6 Beacons

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Khanhduy203/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Khanhduy203/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

**Bounty:** https://make.fun/bounty/best-open-world-game-20261224-0000

You are the courier of the Ember Isles, a lantern-lit island of harbor towns,
farmlands, whispering forest, frostpeak and dunes. Tonight the six Ember
Beacons must burn again — ride the Lanternroad, deliver the satchel, collect
the Lantern Oil, rekindle every beacon, and bring the flame home to the
Shrine of the First Lantern.

![Harbor Town at golden hour — the courier and pet fox, market stalls, a sailboat, the Ember Isles balloon and the cyan route](screenshots/1-harbor.jpg)
![Parchment map of the Ember Isles over the live Old Town](screenshots/2-map.jpg)
![Riding the Ember scooter across the Great Bridge in rainy dusk, route ribbon on the deck, sailboat below](screenshots/3-bridge.jpg)
![Night at the Stone Circle — beacon beam, crescent moon, grey wolves at the treeline](screenshots/4-beacon.jpg)

## How to play

Open `game/index.html` in any browser (no build, no network, no assets —
everything is drawn in code). The first frame is the game: you spawn beside
Harbormaster Ines at golden hour with the route already glowing.

| Input | Action |
| --- | --- |
| **WASD / arrows** | Move (screen-relative) |
| **Shift** | Sprint (stamina) |
| **E** | Talk / deliver / light beacon / refuel |
| **F** | Mount / dismount the Ember scooter (after Miller Bram gives you the keys) |
| **M** | Parchment map overlay |
| **Mouse click** | Plot an A\* route and walk/ride it |
| **Mouse wheel** | Zoom |
| **1–4** | Jump to the four staged scenes |

## The quest chain

1. **A Satchel for the Road** — meet Harbormaster Ines in Harbor Town.
2. **Flour Road to the Windmill** — deliver her letter to Miller Bram; earn the scooter keys.
3. **Lantern Oil** — ride to Foreman Petra at the Copper Mine (mind your fuel — three pumps, free refills, real detours).
4. **Rekindle the Beacons** — light all 6 Ember Beacons; each throws a pillar of gold into the sky.
5. **The First Lantern** — bring the flame to the Shrine and finish the night.

Side content: a 90-second urgent parcel from the Clocktower postbox to the
Ranger Lookout, 24 Ember Shards and 8 Lost Letters scattered across the isle.

## Systems

- **Open world** — 80×80-tile isometric island, seeded and deterministic:
  Harbor Town, Old Town, the Farmlands, Whisperwood, Frostpeak, Ember Dunes
  and Lantern Marsh, split by a river with three bridges, ~500 trees, ~45
  houses with smoking chimneys, lamp-lit cobble roads and dirt trails, and
  thousands of flowers, grass tufts and stones.
- **12 hand-drawn landmarks** — Ember Lighthouse (rotating beam), Clocktower
  Plaza (live clock face), Old Windmill (turning sails), Great Bridge, Star
  Observatory, Hot Springs, Stone Circle, Shrine of the First Lantern, Copper
  Mine, Ranger Lookout, Dune Obelisk and the Sunken Arch — each labelled with
  its distance as you approach.
- **Live routing** — a hand-written A\* (`game/src/route.js`, binary heap,
  octile heuristic, terrain costs, no corner-cutting) draws an animated cyan
  route on the ground, the circular minimap and the parchment map, and
  re-routes whenever your objective changes.
- **Rideable scooter** — the Ember: 8 tiles/sec, fuel that burns as you ride,
  dust trail, speed lines, night headlight, and a long push home if you run
  the tank dry.
- **Day/night + weather** — a 6-minute day starting at golden hour 16:40,
  night tint capped so the world stays readable, lantern/lamp/beacon glow,
  fireflies, clear/cloudy/rain weather with streaking rain.
- **Living isle** — 16 wandering villagers, 5 story NPCs, seagulls over the
  harbor, deer on the riverbanks, sheep, goats, and grey wolves with amber
  eyes at the treeline.
- **Balloon, boats, markets, pet fox** — a striped hot-air balloon drifts
  over the isle trailing its EMBER ISLES banner, four sailboats work the
  harbor, river and shallows, market stalls with striped awnings and string
  lights crowd Harbor Town and Old Town, and your red-scarfed pet fox trots
  at your heel everywhere (all inked on the parchment map too).
- **HUD built to be read** — 240px circular minimap with route and landmark
  icons, quest tracker with distance, compass strip with objective marker,
  health/stamina/fuel bars, 6-slot inventory, collectible counters, zone
  banners and dialogue.
- **Synthesized audio** — WebAudio chimes, quest fanfares, beacon roars and
  an engine hum; no audio files.

## Source layout

Classic scripts under `game/src/` (works from `file://`), one system per file:
`world.js` (seeded generation), `route.js` (A\*), `render.js` (isometric
renderer + landmarks), `entities.js` (NPCs/animals), `vehicle.js` (scooter),
`quests.js` (quest chain), `life.js` (balloon/boats/markets/pet/wolves),
`hud.js`, `map.js`, `daycycle.js`, `shots.js`
(deterministic `?shot=1..4` staging) and `main.js` (state/input/loop).
`main.ts` packages the game and builds the make.fun dossier.
