# Drowned Bells: a Herdr layout

Status (2026-12-19): live in Herdr and in daily use. Harbor, ships, captains, sidebar and bell work. See "Progress" for what is done and what is left.

## Progress

Done and live:

- **Harbor:** pier, bell tower, boat, night colors, moving foam.
- **Sky:** the evening light wanders through the clouds. Three layers (`sky-0.png` to `sky-2.png`) brighten and fade at 7, 9.7 and 12.4 seconds.
- **Slow steps:** floating, sky light, foam and the watching captains move about three times a second, on one shared beat. Cannon, scrubbing, bell and shouting keep their own speed. This took Herdr from about 39% of one core to 14% (measured 2026-12-19, Herdr in front).
- **Ships:** one per workspace, six sail colors, up to six ships. They swap places, rise, sink, and use fog where they cannot sail. Names move with them.
- **Captains:** one per ship, with an own name and a coat in the sail color. Each calls only for the own ship.
- **Crew:** six pirates, sitting on the boat, sinking when their agent is gone, moving through dark mist.
- **Animations:** every pirate has three: working (pier), calling (tower) and resting (boat and ship). The sidebar cards show the same ones. Resting moves on the shared beat, working and calling twice as fast.
- **Sidebar:** grouped by ship, small crew cards, new results on the captain's line.
- **Bell:** swings and rings for `blocked`. A click rings it when nobody calls. The pictures for a call are loaded ahead, so nothing blinks.
- **Character sheet on hover:** job, model, quest, level, XP, stamina, orders and tokens, each pirate in an own color. Every number is real; they exist for Claude Code on this computer (`stats.pl`). Ideas: a level-up flash, medals, a captain's sheet. Counted on hover, at most every ten seconds. Not built: totals per captain, helper agents, other programs.
- **Today's boxes:** one box on Hodd's pile per finished task, as big as the work was long (under 2 minutes, under 10, more). Nine are drawn, the sign counts on. Boxes of a closed workspace stay. A click on the pile sends the boat away with all boxes; today's count stays. A day starts at five in the morning: what is left from before is shipped when the person first sees the harbor, three seconds in. A task you stop yourself counts too: Herdr reports both the same way. While Herdr is closed nothing is counted.
- **Bell tower labels:** two at most, then `+N more`.

Left, nothing decided yet:

- Ideas from this plan that are not built: crabs for helper agents, rain and sunrise, a click on `+N` that lists the hidden agents.


## Story

Ghost pirates raise lost bells from a drowned town. Each finished task raises one bell.

**The town.** A harbor town lived by its bells: one for morning, one for fishing, one for coming home. One night the sea rose and took everything. The bells sank, and the town went silent.

**The fleet.** Maren's ship was not the only one lost that night. A whole fleet lay in the harbor, and every ship went down with its crew. Now they rise again, one by one, each with its own sail. They share the old pier, the small boat and the last bell.

**The crews.** They woke as ghosts and cannot rest until every bell rings again. So they work at the old pier and raise the bells, one by one.

**The captains.** Each captain gave the order to stay that night, and each went down with the ship. In death they look alike: the sea took their faces, and left only their names and the color of their coats. The oldest, in navy, is Maren Saltmarrow.

**The fog.** Ghost ships don't always sail. When the way is blocked, they fade into the fog and come out somewhere else.

**When a ship is no longer needed,** it goes back down, crew first, captain last. It's not sad: their work is done, and they can rest.

**You.** You are the last living person in the harbor, the Bell Keeper. Ghosts can do the work, but they cannot choose for the living. When they need an answer, they ring the one bell still standing, and wait for you. You may ring it as well. The ghosts don't answer, but they like to hear it.

| In the story | In Herdr |
|---|---|
| A ship of the fleet | a workspace |
| A ship rises, or goes back down | a workspace is opened, or closed |
| The captain of a ship | how that ship's crew is doing |
| A bell to raise | a task |
| Work on the pier | `working` |
| Ringing the tower bell | `blocked` |
| Violet light in the tower: the sea fights back | `error` |
| On the small boat with a golden bell: one is raised, waiting for you to see it | `done` |
| Resting on their own ship, their home | `idle` |

- **Captain Maren Saltmarrow**, the oldest captain, wears navy on the ship with the grey sail. Watches over the own crew and never rests, like every captain.
- **Tobb** fires the cannon over the water to shake the bells loose from the mud.
- **Isolde** remembers the old streets and maps where each bell sank.
- **Sister Brine** rang the bells when alive. Now hammers the broken ones back into shape.
- **Old Ladle** cooks for a crew that cannot eat. Nobody has told the cook.
- **Nix**, the youngest, is the cabin boy. Every raised bell drips mud and seaweed on the pier, so he kneels and scrubs the planks by hand. Each time he hopes the mud hides the small bell from home. When the work is done, he climbs to the crow's nest and keeps looking for it.
- **Hodd**, the porter, packs every raised bell into a box and piles the boxes at the end of the pier, until the boat takes them away before dawn. When there is nothing to carry, he sits on the box.

**Main rule: place = state, crew member = agent.** One look at the place tells who needs you.
The captains are not agents. Each one shows the status of the own ship's crew.

## Original by design

- Only a general mood (dark, nautical, melancholy) is shared with other games and films.
- No names, characters, places, logos, music or text from them, and never in an image prompt.
- No bug characters, white masks, horns, needles, silk or red cloaks.
- No red bandana, beaded dreadlocks or braided goatee.
- Crew symbol: a cracked bell, not a skull.
- Film pictures are never attached to an image prompt.

## Colors

| Use | Color |
|---|---|
| Deep water (background) | `#0b1a1f` |
| Panels | `#12282d` |
| Old copper (borders) | `#4f8a7b` |
| Lantern light (working, highlights) | `#e8b04a` |
| Coral (blocked) | `#e8694a` |
| Pale foam (text) | `#d9e4dc` |
| Violet dusk (error) | `#7a5c8e` |

## 1. Crew

Six crew members are agents. Each tab keeps its own member, also after restart.

Drowned ghosts: pale grey-green skin, glowing teal eyes, wet ragged clothes with dripping hems.
Eerie but friendly. No gore, skulls or bones. Solid bodies, because faded means "other workspace".
Each keeps one muted clothing color, to stand out on the dark sea. Slow floating and a faint teal glow are drawn in code.

| Member | Look | Ghost detail | Tool |
|---|---|---|---|
| Isolde, navigator | Very tall and thin, long faded green coat, brass spectacles | Torn grey veil, glowing teal map lines | Large sea chart |
| Tobb, gunner | Short, very round, ginger sideburns, striped shirt, scorched apron | Barnacles on one arm, teal cannon smoke | Cork cannon |
| Sister Brine, bell keeper | Broad shoulders, grey hooded wool robe, rope belt | Coral growing on her shoulders | Hammer |
| Old Ladle, cook | One arm, huge belly, cream shirt, tiny knitted cap | Seaweed moustache, teal soup steam | Giant ladle |
| Nix, cabin kid | Small, skinny, messy hair, oversized shirt | Palest one, oversized boots dripping water | Rope |

Helper agents are small ghost crabs beside their starter.
Until a member has art, a finished member stands in.

### The captains

All share Maren's picture: lean ghost, dark pirate hat with copper trim and a cracked bell badge, seaweed in a tangled grey beard, eyepatch, one glowing teal eye, peg leg, dark navy cloak with mustard lining, hook with a teal lantern.
Every ship has its own captain: Maren's picture with a coat in the sail color (navy on the grey ship), the same near, far and in the sidebar. The captain of the active workspace stands on the small pier beside the ship, the others at the front of their ships; changing the workspace hides the change in mist. Each calls only for the own ship, on a small ship with a glow. A captain on board goes down with the ship when its workspace is closed, the one on the pier fades. | Coat | First captain | Second, when the coat repeats |
|---|---|---|
| Navy (grey sail) | Maren Saltmarrow | Orla Greytide |
| Red | Corin Redwake | Tamsin Emberlow |
| Gold | Odile Brasswater | Perrin Goldmere |
| Blue | Jory Bluefathom | Wren Coldharbor |
| Bone | Edda Palefoam | Lorcan Whitewrack |
| Green | Silas Greenkelp | Hester Mosswick |

A workspace keeps its captain, also after a restart. Names repeat only from the 13th workspace.

First match wins:

| Crew | Captain |
|---|---|
| Someone `blocked` | Shouts, points the hook at the bell tower, coral lantern |
| Someone `error` | Same, violet lantern |
| Someone `working` | Stands watching, lantern raised and bright |
| All resting | Same watching pose, lantern dim |
| No agents | Same watching pose, alone, lantern dim |

Click a captain on the big ship: goes to the agent of this workspace that has waited longest. If nobody needs you, opens the newest `done` one.
Captains have no name tag in the harbor; hover shows `Captain Maren Saltmarrow · <workspace>`. Two animations: keeping watch, and shouting with the staff raised and a coral or violet lantern.

### More agents than members

- A new agent gets the least-used member, so twins appear only from the seventh agent.
- Twins get a number on the tag, like `Isolde 2`.
- Example with 12 agents: each of the six members twice, plus the captains.
- A place shows up to 6 agents, then `+1`, `+2` and so on.
- When a place is full, the current workspace shows first. In `blocked`, the longest waiting shows first.

## 2. States: 4 places

| Place | Meaning | States | Animation |
|---|---|---|---|
| Pier | Busy | `working` | Working |
| Bell tower | Needs you | `blocked`, `error` | Calling |
| Small boat | Has news for you | `done` | Resting |
| Shipwreck | At home | `idle` | Resting |

States that share a place differ only by a mark, drawn in code:

| State | Mark |
|---|---|
| `working` | Pier lamps glow yellow |
| `blocked` | Coral glow, large coral tag, bell swings |
| `error` | Violet glow, tag with a cracked bell |
| `done` | Bright lantern, small shiny bell above the head |
| `idle` | Dim lantern, no mark |

`blocked` stands in front of `error`.

Herdr turns `done` into `idle` once you look at it, so the member goes home from the boat to the ship by itself.

Fixed spots, so nobody moves when others come or go:

- Long pier, left to right: Tobb, Isolde, Brine, Ladle, Nix, Hodd, then the boxes. The small pier beside the ship is for the captain of the active workspace.
- Ship, back to front: Ladle, Brine, Hodd, Isolde, Tobb. Nix keeps lookout in the crow's nest, above everyone.
- A twin stands smaller, behind.
- The pier and the ship show up to twelve pirates, six in front and six behind. The bell tower and the boat show up to six, then `+N`.
- The bell tower names the two most urgent agents; the others are counted as `+N more`.
- Idle members have no name tag. Hover shows the name.
- When an agent is gone (tab or workspace closed), its pirate sinks into the sea: about 2 seconds, calm, no sound.
- Every workspace has its own ship with its own sail color. The active one is big in front, the others are small in the open sea; a click goes there. Long pier, tower and boat are shared. The small pier belongs to the captain of the active one. Up to six ships: the big one, three on the left and two on the right (they get smaller from the fifth workspace on), six sail colors. From the seventh on, or without room, a workspace is a name at the top left; its ship comes and goes through mist.
- Ships move: a switch lets the two ships swap places (through mist when one lies beyond the pier), a new workspace rises from the sea, a closed one sinks after its crew. The name moves with its ship.
- Night colors: the crew is dark and cold but solid. Only eyes, map, lantern and cannon fire glow. Originals are in `bright/`. The captain's sidebar card uses lighter `card-*` pictures.
- Small ships lie in open water below the ruins, with moving foam at the hull and the name below it.
- With three or more names beside the boat, the right side stays free for them: up to three small ships share the left side, the rest become names.
- On the small boat they sit: the near side of the boat hides their legs.

| Member | Working | Calling | Resting |
|---|---|---|---|
| Isolde | Draws on the map with a quill | Waves the map | Looks up at the sky |
| Tobb | Fires the cannon | Fires a flare upwards | Dozes off standing |
| Brine | Hammers a broken bell | Shakes the hammer in the air | Bows the head |
| Ladle | Stirs the pot | Waves the ladle | Rubs the belly |
| Nix | Kneels, scrubs the pier by hand | Jumps, waves both arms | Keeps lookout, hand above the eyes |
| Hodd | Lifts a box and puts it back | Shakes the box above the head | Sits on the box, wipes the forehead |

All of this is built. `acts` in `model.js` holds the picture of each act and its box, because raised arms stick out above the sprite. The captains have two animations: watching and shouting.

### Moving between places: mist

Nobody walks. The member vanishes into sea mist and appears at the new place, in about one second:

1. The old animation stops.
2. Mist rises around the member, who fades out.
3. Mist rises at the new place, and the member fades in.
4. The new animation and its mark start.

- Same effect for every move: pier, bell tower, boat and ship.
- One mist image shared by all members, drawn in code in the colors of the ships' fog. No walking art.
- If the state changes again during the mist, go straight to the newest place.
- The sound and the coral tag never wait for the mist.
- `blocked` and `error` share the tower: no mist, only the mark changes.
- Arriving at the boat as `done`: the small shiny bell drops in, bounces once, then stays still.
- Fallback if fading is not smooth in Herdr: disappear and appear at once.

Maybe later, if missed in daily use: separate `done` or `error` animations, about 2 generations each per member.

## 3. Background layers (scene 512x288, sea continues on both sides)

1. Sky and clouds, drifting slowly
2. Drowned town in fog
3. Large shipwreck, flickering hull lights
4. Sea, gentle waves
5. Three places with empty, flat floors: pier, bell tower, treasure boat. The boat has no roof and a wide deck.
   Mooring platform: empty floor for Captain Maren. Broken steps are decoration only
6. Front: chains, seaweed, mist

Extras: rain when something is in `error`, calm sunrise when everything is `done`.

### Swinging bell

- Two images: the harbor with an empty bell tower, and the copper bell with its rope on a transparent background.
- A few tilted frames of the bell loop over the tower. No PixelLab generations.
- Swings while someone is `blocked`, and for three swings after a click. Still for every other state, also for `done`.
- Loaded ahead together with the glows and the shouting captains: a picture that is still loading left a gap at the first call.

### Rule: nothing moves by itself

One animated picture or one `.loop()` makes Herdr redraw the whole window nonstop, however slow it is. Turning off only some of them saves nothing. So every animation is a strip of still frames (`*-strip.png`), and `step` in `main.js` redraws only when the next frame is due. Short `.transition()`s are fine.
A test fails when an animated picture or a loop comes back. The `.webp` files in `assets/` are only the source for the strips.

## 4. Interactive UI

| You do | What happens |
|---|---|
| Hover member | Glow, plus name, workspace, state and time |
| Click member | Opens that terminal |
| Click tower bell | While someone calls: goes to the agent that has waited longest. Else the bell rings: three swings with its sound |
| Click a small ship or a name at the top left | Goes to that workspace |
| Click the captain of the big ship | Goes to the agent of this workspace that has waited longest, else its newest `done` |

- `blocked`: bell swings, coral glow, large tag. Always the loudest thing on screen.
- Other workspaces fade, except `blocked` and `error`. Only their tags show the workspace name.
- Built instead of raised bells on the ship: the pile of boxes.
- Short panel: only members and tags, no extras.
- No approving from the scene: too easy to approve without reading.

## 5. Sidebar: crew cards

Grouped by ship: a captain card per workspace, with a card per agent below. Our own code, art and colors.

```
+------------------------------+
| [coat]  Capt. Saltmarrow     |   captain card, coat in the sail color
|         shop · 1 needs you   |   only the own crew
+------------------------------+
  +----------------------------+
  | [Tobb]  Tobb  Calling   2m |   coral border
  |         FIX-1024           |   tab name
  +----------------------------+
```

- The captain's line: the workspace, cut off when there is no room, then `1 needs you`, else `1 working · 1 new result`, else `All resting`.
- Ships that call come first, the others keep the order of the workspaces. Inside a ship: needs you, working, done, idle.
- The same tab has the same pirate in the sidebar and in the harbor.
- Click a card: opens that agent. Click a captain: the own agent that has waited longest, else the newest `done`, else the workspace itself.
- Sea green cards, copper borders, coral when `blocked`, violet when `error`, shiny bell when `done`.
- Crew cards are lower than captain cards, with smaller text and picture. `line_height` takes a multiple of the text size, not pixels.
- Narrow sidebar: only the pictures.
- Needs only one still image per pirate. The same images are the bases for the harbor animations.

## 6. Sounds and messages

- Herdr already plays a sound and shows a clickable message for `done` and `blocked`, unless you are looking at that agent.
- `blocked` rings our own bell, `sounds/blocked.mp3` (three louder rings). `done` plays four short retro beeps, `sounds/done.mp3`, so a bell always means "needs you", or that you clicked it.
- Active since 2026-12-18. Set in Herdr's `settings.json` and apply to all layouts.

## 7. Order

| Phase | Result | State |
|---|---|---|
| 1 | Crew pictures, sidebar | Done |
| 2 | Background | Done, flat picture with moving parts on top |
| 3 | Harbor, Tobb, Maren watching | Done |
| 4 | Maren shouting, clicks, hover, glow, mist, swinging bell, tests | Done |
| 4b | A ship and a captain per workspace, ship movement, bell on click | Done |
| 5 | Isolde and Brine working | Open |
| 6 | Ladle working, crabs. Nix is done | Ladle and crabs open |
| 7 | Boxes for finished tasks | Done |
| 8 | Weather | Open |

## Tested

- `model.test.mjs`: 108 tests pass (2026-12-19). 158 bugs added on purpose (`tools/breaks.py`) were all caught.
- Seen live: ships swapping places, six and seven ships, rising and sinking, several captains calling at once, `blocked` and `error`, new results, dark mist, a click on the bell.

## Not seen live yet

- Clicks on the captains and their sidebar cards, and their hover texts.
- The folded narrow sidebar.
- Four or more agents calling at once, and three or more finished pirates on the boat.
- Six real workspaces that all have a crew.
- Turning around half way while ships swap places.
- What Herdr shows with no workspace at all.
- That the harbor really stops drawing while the window is hidden, and starts again after.

## Files

- `LICENSE` (MIT, for code, text and sound), `LICENSE-ART` (the pictures; PixelLab does not allow training AI models on them), `LICENSE-APACHE` and `NOTICE` (the parts based on Herdr).
- `RECIPE.md`, `preview.png`: for herdr.dev. The folders `layouts/` and `mods/` must stay at the top level for it. The preview is a real shot with invented names; the spaces, tabs and terminal text in it are painted over.
- `README.md`, `docs/`: the introduction and its pictures. `tools/header.py` makes the cast strip; `overview.png` and `sidebar.png` are real shots with invented names.
- `mods/drowned-bells/`: the mod. `model.js` has the rules, `main.js` draws the harbor, `cards.js` the sidebar, `assets/` the pictures.
- `layouts/drowned-bells.json`: the layout. Both are installed in `~/.config/herdr-app/`; change them here first, then copy.
- `model.test.mjs`: run with `node --test model.test.mjs`. Needs `ffmpeg` and `webpmux`.
- `tools/`: the scripts that make the pictures, and `breaks.py`. They write straight into `assets/`; previews go to `tools/work/`, which can be deleted. Run on 2026-12-19, they gave exactly the live pictures. Order, when one changes:
  - Captains and crew: `hat.py`, `captain.py` (then copy its three `maren-*.webp` from `assets/` to `bright/`), `night.py`, `card.py`, `mates.py`, `cards_coats.py`
  - Ships: `ship_layers.py` (uses `long_pier.py`), `sails.py`.
  - Sky light: `sky.py`, from `sea.png`. Run it again after `ship_layers.py`
  - After anything that writes a `.webp`: `strips.py` (a name as argument makes only that strip). New timings also go into `reels` in `model.js`
  - The piers, the ship's rope and the box: `piers.py`, always after `ship_layers.py`. Then `boat.py`, which cuts the boat out of the sea, and `boat_acts.py`, which makes its trip from the PixelLab frames in `boat-acts/`. `crew-views/` and `crew_views.py`: the crew on the moving boat. `left.py`, always last: the pictures for the ships on the right, turned around
  - The sounds: `bell.py`, `done.py`
  - Fog, mist, moving water: `fogbank.py`, `puff.py`, `water.py`
  - New sail color: add it in `sails.py`, `mates.py` and in `sails` in `model.js`, then run `sails.py`, `mates.py`, `cards_coats.py`
- `bright/`: the crew pictures before the night colors.
- `mods/drowned-bells/sounds/`: `blocked.mp3`, the bell, and `done.mp3`, the retro beeps.
- `settings-before-bells.json`: Herdr's settings before our sounds. Personal, so not in git.
- `base-ghost-dark.png`, `maren-hat.png`, `maren-shout/`, `wreck-source.png`, `harbor.png`: sources that the scripts read.
- `crew-acts/`: the PixelLab frames of the other 16 animations. `tools/acts.py` picks, cleans and crops them into `bright/`; run `night.py` and `strips.py` after it.
- `harbor-source.png`, `tobb-fire/`, `nix-scrub/`: originals from ChatGPT and PixelLab. No script reads them, but they cannot be made again.
- Other layout back: `herdr-app do layout.switch --name middle-earth`.
