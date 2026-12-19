# Drowned Bells

A ghost pirate harbor at dusk lies above your terminal. Every space is a ship, every agent is a drowned pirate, and the place where a pirate stands tells you what the agent does: on the pier it works, at the bell tower it needs you, on the small boat it has a new result, on its ship it rests. When someone needs you, the bell swings and the captain shouts.

![Drowned Bells](preview.png)

## What you see

The window is a row with no system title bar; the macOS window buttons sit at `[12, 16]`. Theme `graphite` with its own colors. Interface and terminal fonts are the person's own.

- **Sidebar, left, 268px** (min 44, max 480, not resizable), on `chrome`:
  - **Top**, 46px, and **spaces** (weight 1, min 90): Herdr's own `sheet-side`.
  - **Crew** (weight 3, min 90): a card per ship with its captain, then a smaller card per agent. Captain card: 44px picture, "Capt. <family name>" in semibold, and one smaller line: the space's name, cut off when there is no room, then "1 needs you", or "1 working · 1 new result", or "All resting", or "Waiting for a crew". Crew card, 14px further in: 30px picture, the pirate's name, a status word (Working, Calling, In trouble, New result, Resting), how long, and the tab's name below. Coral border for blocked, violet for error.
  - **Foot**, 32px: `sheet-side`.
- **Right column:**
  - **Tabs**, 46px: Herdr's own `sheet-tabs`.
  - **Harbor** (weight 1, min 120): the scene. A 4px divider below it can be dragged.
  - **Terminal** (weight 1, min 180): panes with a 32px `sheet-pane` header, corners of 11px. A Files/Changes panel (368px) starts hidden on the right.

**The scene**, left to right: up to three small ships in the open sea, the big ship of the active space, a wooden pier with four lamps, a stone bell tower, a small roofed boat in front of it, and up to two small ships on the right. Behind them a drowned town, and orange evening light in the clouds. One art pixel is 2 image pixels, and all sizes below are in art pixels: the scene is 832 x 288 from x = -320, the painting behind it 1800 x 508 from (-803, -110), so wide blocks still show sea. The scene is scaled to fit and centered.

**The crew:** Tobb the gunner, Isolde the navigator, Sister Brine, Old Ladle the cook, Nix the cabin kid and Hodd the porter, 64 x 64 each, Nix at 0.8. Solid, dark and cold colors; only eyes, map, lanterns and cannon fire glow. The captain is 80 x 88 and wears a hat and a coat in the color of the sail.

**Colors:** canvas `#08141a`, chrome `#0d1f25`, background `#0b1a1f`, surface `#12282d`, border `#33605a`, selected `#26504f`, text `#d9e4dc`, muted `#a9bdb6`, accent and working `#e8b04a`, blocked `#e8694a`, error (ansi5) `#a98bc4`, done `#6fc9a8`. Sails in this order: grey, red, gold, blue, bone, green.

## How it behaves

- **Working:** on the pier, each pirate at a fixed spot. Tobb fires the cannon, Isolde draws on the map with a quill, Brine hammers a broken bell, Ladle stirs a steaming pot, Nix scrubs the planks. Hodd lifts a box at the right end, beside the pile of boxes. The lamps glow yellow.
- **Blocked:** at the bell tower. Tobb fires a flare, Isolde waves the map, Brine the hammer, Ladle the ladle, Hodd the box, and Nix jumps. The bell swings, a coral glow lies behind it, a coral label says `NEEDS YOU <tab>`, and the captain of that ship shouts with a coral lantern.
- **Error:** also at the tower, in violet. The bell hangs still.
- **Done:** sits in the small boat with a golden bell above the head. Herdr turns done into idle once you look at the tab.
- **Idle:** rests on the own ship: Tobb dozes off, Isolde looks at the sky, Brine bows the head, Ladle rubs the belly, Hodd sits on the box and wipes the forehead, Nix keeps lookout in the crow's nest. The same on the boat. No name label, only on hover.
- **Other spaces:** their pirates on the pier and the boat are half see-through. Blocked and error never fade.
- **Labels:** the tab's name under everyone who is not idle. The tower shows two names at most, then `+N more`.
- **Moving:** nobody walks. A pirate fades into mist and appears at the new place, 1.35s in all. An agent that is gone sinks into the sea in 2.4s.
- **Ships:** selecting another space makes the two ships trade places in about 1.5s, through fog when something is in the way. A new space rises from the sea, a closed one sinks with its captain. The name label moves with its ship.
- **Casting:** a pane keeps its pirate, also after a restart. A newcomer gets the pirate used least; twins are called `Tobb 2`. A space keeps its sail color the same way.
- **Ships on the right** look to the left, with captain and crew (`left-*.png`), so every ship looks at the harbor. They change sides in the mist.
- **Boat trip:** a click on the pile ships the boxes. They hop on board one by one (0.45s each, 0.13s apart, the top ones first), the rope goes, the boat turns around in 3s (19 pictures, 0.16s each) until it is seen exactly from the side, sails out to the right in 14s, stays away 1s, comes back empty in 14s and swings back to how it lay (4 pictures, 0.22s each). Always front first, with a swinging lantern (8 pictures on the beat), rocking, with foam. Done pirates ride along; their labels and clicks are off until it is back. The sign goes from `12 boxes` to `12 shipped today`, or `3 boxes · 12 shipped`. Boxes of an earlier day (`5 from before`) are shipped by themselves once the window has been visible for 3s. They are stored as shipped at the start, so a restart never brings them back. Layers: `boat.png` or a picture of the trip, boxes, pirates, `boat-front.png`, all in one element that moves; pirates and boxes turn with the boat, and on the way the pirates look ahead (`<pirate>-views-strip.png`: left, left from behind, from behind, right from behind, right); `boat-rope.png` stays.
- **Captain of the active space:** on the small pier between the big ship and the long pier, not on deck; the other captains stand on board at the front. Selecting another space hides the change in mist.
- **Today's boxes:** when a tab's agent goes from working to done or idle, a box like Hodd's (`crate.png`) falls onto the pile at the right end of the long pier in 0.6s. Scale 0.6 under 2 minutes of work, 0.8 under 10, else 1; waiting for an answer does not count. Six boxes make two stacks with the biggest at the bottom, three lie in front, and after that a new box covers the oldest in front. A sign above says `12 boxes`; the hover text gives each workspace's share, with `(closed)` for a closed one. In `localStorage`, counted by the harbor only. A day starts at five in the morning. Questions, errors and helpers fill no box.
- **Clicks:** a pirate or crew card opens that agent. The captain of the big ship, or a captain's card, opens the agent of that ship that has waited longest, else its newest result; a card with neither selects the space. A small ship or a name at the top left selects that space. The bell opens the agent of all spaces that has waited longest; when nobody calls, it swings three times with its sound (3.24s).
- **Hover:** after 350ms a character sheet, 300px wide, square, with a 2px frame in the pirate's own color. Moving portrait, name, gold level badge, job and model, captain; quest (the tab) with state and time; stamina and XP as bars of ten blocks; boxes for orders (prompts), tokens written and tokens read; one line of story. Level n starts at n x n thousand written tokens. Stamina is the room left before the size at which the chat was last shortened: green, amber from half, coral from a quarter. Never shortened: the context size, no bar. The numbers are only for Claude Code on this computer: `hc get` gives the process number, `stats.pl` counts that chat's file and prints numbers only. One card at a time, opened by us, because pirates overlap. For a captain, a plain line: where a click leads.
- **Folded sidebar** (under 160px): only the pictures, 32px.

## Built from

- `layouts/drowned-bells.json`: the tree above, based on Herdr's `main` layout. Blocks: `sheet-side` (`part`: `top`, `spaces`, `foot`), `sheet-tabs`, `sheet-pane`, `files` and `changes` from Herdr, and `drowned-bells` twice: plain for the harbor, `{ "part": "cards" }` for the crew.
- `mods/drowned-bells/`:
  - `model.js`: all rules and positions, without Herdr, so Node can test it.
  - `main.js`: one view for both parts; draws the harbor.
  - `cards.js`: the crew cards.
  - `assets/`: the pictures. `sounds/blocked.mp3`: the bell. `sounds/done.mp3`: four short square beeps going up (D5, F sharp 5, A5, D6), half a second.
- From `herdr`: `agents`, `terminals`, `spaces`, `settings`, `theme`, `window`, `props`, `checking`, `playSound`, `setAgentOrder`, and `run` with `pane.focus`, `terminal.peek` and `space.select`.
- `localStorage`: `cast` (pane to pirate, the last 200) and `sails` (space to color, the last 60).
- No network, no other programs, no `keys.json`.
- **Art:** AI-generated pictures (the crew with PixelLab, the harbor with ChatGPT), edited, recolored and animated by the Python scripts in `tools/`. See `LICENSE-ART`: the pictures may not be used to train AI models.
- **Optional:** `"sounds": { "enabled": true, "blocked": "mods/drowned-bells/sounds/blocked.mp3", "done": "mods/drowned-bells/sounds/done.mp3" }` in `settings.json`. It applies to all layouts, so ask the person first.

## Watch out

- **Nothing may animate by itself.** One animated picture or one `.loop()` makes Herdr redraw the whole window nonstop, however slow it is. Every animation is a strip of still frames (`*-strip.png`, each frame followed by a gap of 1/16 of its width) in a box that clips it, and a timer redraws when the next frame is due. Slow things share one beat of 300ms. Short `.transition()`s are fine. The `.webp` files are only the source of the strips.
- **Load the calling pictures ahead.** A picture that loads at the first call leaves a hole for a moment, so the calling pirates, the shouting captains, the bell and the glows are always there, 1px large and invisible.
- **`line_height` is a multiple of the text size**, not pixels.
- **A transition needs the same `id` and a mounted element.** Keep the pictures of a moving ship until the trip is over.
- **Order of layers:** ship, its crew, then the near side of the ship and the foam, so the crew stands in the ship and not on it. The same for the boat.
- **Limits:** six ships; from the seventh space on, or in a narrow window, a space is a name at the top left. The pier and the ship show up to twelve agents, the bell tower and the boat up to six, then `+N`. Below 0.6 of the full size, the name labels are left out.
- **Raised arms:** pictures are larger than the 64 x 64 sprite. `box` says where they lie; on a card the pirate gets smaller, so nothing sticks out.
- **Not built yet:** nothing opens a list of the agents behind `+N`.
- Made with Herdr 0.1.21 on macOS. Linux and Windows are untested.

## Done when

- `herdr-app check mods/drowned-bells` passes and `herdr-app status` shows no errors.
- `node --test model.test.mjs` passes (needs Node, `ffmpeg` and `webpmux`).
- An agent that starts to work stands on the pier, one that asks something stands at the swinging bell with a coral `NEEDS YOU` label, a finished one sits in the boat, and one you have looked at is back on its ship.
- Selecting another space makes the ships trade places, and the names go with them.
- A click on the calm bell swings it three times and then it hangs still.
- With everyone at rest, the window is redrawn about three times a second, not nonstop.
