<p align="center">
  <img src="docs/header.png" alt="The captain, Tobb, Isolde, Sister Brine, Old Ladle, Nix and Hodd as pixel sprites" width="640">
</p>

<h1 align="center">Drowned Bells for Herdr</h1>

<p align="center">
  <em>When they need you, they ring the bell.</em><br>
  A ghost pirate harbor for the <a href="https://herdr.dev">Herdr</a> desktop app.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Herdr-layout-4f8a7b" alt="Herdr layout">
  <img src="https://img.shields.io/badge/macOS-tested-e8b04a" alt="Tested on macOS">
  <img src="https://img.shields.io/badge/code-MIT-4e7a32" alt="Code under the MIT license">
  <img src="https://img.shields.io/badge/crew-5%20ghosts-7a5c8e" alt="5 ghosts">
  <img src="https://img.shields.io/badge/fleet-6%20sails-e8694a" alt="6 sail colors">
</p>

Your agents become ghost pirates and your spaces become their ships. One look at the harbor tells you who works, who rests and who needs you.

<p align="center"><img src="docs/overview.png" alt="The harbor: a big ship with a lookout, its captain on a small pier, three small ships looking at the harbor, four pirates at work with a quill, a hammer, a pot and a pile of boxes, one firing a flare at the bell tower and one on the small boat" width="1000"></p>

- **Agents:** Tobb, Isolde, Sister Brine, Old Ladle, Nix and Hodd. Where they stand is what they do.
  - **Working:** on the pier. Tobb fires the cannon, Isolde draws on the map, Brine hammers a bell, Ladle stirs the pot, Nix scrubs the planks and Hodd lifts boxes.
  - **Blocked:** at the bell tower. The bell swings, and a coral label says `NEEDS YOU`.
  - **Error:** at the bell tower too, in violet light.
  - **Done:** on the small boat, with a golden bell above the head.
  - **Idle:** at home on their ship. Nix keeps watch in the crow's nest.
- **Spaces:** each space is a ship with its own sail color. The active one lies in front. Switch spaces and the ships trade places. A new space rises from the sea, and a closed one sinks.
- **Captains:** every ship has one, with a name and a coat in the color of its sail. The captain of the workspace you are in stands on the small pier beside the ship, the others stay on board. The captain shouts when the crew needs you.
- **Sidebar:** the crew, grouped by ship. Each card shows the pirate, what they do, for how long, and the name of the tab.
- **The bell:** click it. If someone is calling, it takes you to the agent that has waited longest. If not, it just rings.
- **Today's boxes:** Hodd packs every finished task into a box at the end of the pier. Small is under 2 minutes of work, medium under 10, big is more. Hover over the pile for each workspace's share. Click it, and the small boat ships all boxes and comes back empty. A new day starts at five in the morning: boxes from before leave by themselves when you first look at the harbor.
- **Evening light:** it wanders slowly through the clouds.

<p align="center"><img src="docs/sidebar.png" alt="The sidebar: captains of four ships with their crew below" width="268"></p>

## The story

A harbor town lived by its bells. One night the sea rose and took everything, and a whole fleet went down with its crews. Now the ships rise again, one by one, and the ghosts raise the lost bells from the sea. Each finished task is one bell.

You are the Bell Keeper, the last living person in the harbor. Ghosts can do the work, but they cannot choose for the living. When they need an answer, they ring the one bell still standing, and wait for you.

## What you can click

| Click | What happens |
| --- | --- |
| A pirate, or their card | Opens that agent |
| The captain of the big ship | Opens the agent that has waited longest, or else the newest result |
| A captain's card | The same for that ship, or else goes to the space |
| A small ship | Goes to that space |
| The bell | Goes to the agent that has waited longest, or else rings |
| The pile of boxes | The small boat ships them |

Hover over a pirate or a card for the character sheet: job, quest, level, stamina and more.

<p align="center"><img src="docs/sheets.png" alt="Six character sheets, one per pirate, each in its own color, with portrait, level, quest, stamina, XP and token counts" width="952"></p>

## Install

Made with Herdr 0.1.21 on macOS. Linux and Windows are untested.

### Tell your agent

Paste this to an agent in Herdr:

```text
Read ~/.config/herdr-app/AGENTS.md, then add this layout: https://github.com/ibrohhm/herdr-drowned-bells/tree/main
```

For the agent: [RECIPE.md](RECIPE.md) describes the layout. Copy only `layouts/drowned-bells.json` and `mods/drowned-bells/` to the same places in Herdr's app home. The sounds below change the person's settings for all layouts, so ask first.

The mod uses no network and starts no programs. It remembers which pirate belongs to which tab and which sail to which space, in Herdr's own storage.

### By hand

```sh
git clone https://github.com/ibrohhm/herdr-drowned-bells
cd herdr-drowned-bells
cp -R mods/drowned-bells ~/.config/herdr-app/mods/
cp layouts/drowned-bells.json ~/.config/herdr-app/layouts/
herdr-app check ~/.config/herdr-app/mods/drowned-bells
herdr-app do layout.switch --name drowned-bells
```

`ctrl-shift-l` switches back to another layout. To update, run `git pull` in the folder you cloned, then the last four commands again: they replace the files of this layout.

### The sounds (optional)

To hear the bell when an agent needs you, and four retro beeps when one is done, set this in `~/.config/herdr-app/settings.json`. It applies to all layouts. Leave out `done` to keep Herdr's own sound for it.

```json
"sounds": { "enabled": true, "blocked": "mods/drowned-bells/sounds/blocked.mp3", "done": "mods/drowned-bells/sounds/done.mp3" }
```

## Good to know

- From the seventh space on, or when the window is too narrow, a space is a name at the top left instead of a ship.
- **Character sheet:** the level and XP grow with the tokens an agent wrote in this chat. Stamina is the room left before the size at which the chat was last shortened; a chat that was never shortened shows its context instead. Orders are your prompts. These numbers work for Claude Code on this computer. A small script, `stats.pl`, reads that chat's file in `~/.claude` and passes on only the model's name and counts. No text is shown, saved or sent. It needs Perl, which macOS has. Work by Claude's own helper agents is not counted.
- With more than six agents, pirates appear twice: `Tobb 2`, `Isolde 2`.
- Slow things move about three times a second, on purpose: a nonstop animation makes Herdr redraw the whole window all the time.

## Editing the art

Pure Python scripts in `tools/` make most of the pictures. They need `ffmpeg` and the WebP tools (`webpmux`, `img2webp`, `dwebp`). For example:

```sh
python3 tools/sails.py    # the ships in six sail colors
python3 tools/sky.py      # the light in the clouds
python3 tools/strips.py   # the frames of every animation, after changing a .webp
python3 tools/header.py   # the cast strip at the top of this README
```

[PLAN.md](PLAN.md) has the full list, the order to run them in, and all the rules of the harbor. [RECIPE.md](RECIPE.md) is the brief to build it again from an empty folder.

## Tests

```sh
node --test model.test.mjs   # the rules and the pictures
python3 tools/breaks.py      # breaks the rules on purpose and checks that the tests notice
```

## Credits

The art began as AI-generated pictures: the crew and the boat's trip with [PixelLab](https://www.pixellab.ai), the harbor with ChatGPT. The scripts in `tools/` then edited, recolored and animated them, and drew the rest. The tabs, the pane headers and the list of spaces are Herdr's own.

## License

- **Code, text and sound:** [MIT](LICENSE).
- **Pictures:** [LICENSE-ART](LICENSE-ART). Free to use, change and share, also commercially, but not for training AI models.
- **From Herdr:** the layout file and one small function are based on Herdr Desktop and stay under the [Apache License 2.0](LICENSE-APACHE); [NOTICE](NOTICE) has the details.

This is not an official Herdr project.
