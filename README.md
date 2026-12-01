<p align="center">
  <img src="assets/logo.png" alt="Poké Fighters Z" width="380">
</p>

<p align="center">
  A 2D arena fighter for all 386 Pokémon of Generations 1 to 3.<br>
  Real stats, real moves and the real type chart, played in the browser or on Android.
</p>

<p align="center">
  <a href="https://github.com/amoldalwai/PokeFightersz/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/amoldalwai/PokeFightersz?label=release&color=2f7fe0"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platform-web%20%7C%20Android-3450e0">
  <img alt="Roster" src="https://img.shields.io/badge/roster-386%20Pok%C3%A9mon-ffb73a">
  <img alt="Data" src="https://img.shields.io/badge/data-PokeAPI-ee5a3a">
</p>

<p align="center">
  <a href="https://amoldalwai.github.io/PokeFightersz/"><b>Play in the browser</b></a> &nbsp;|&nbsp;
  <a href="https://github.com/amoldalwai/PokeFightersz/releases/latest"><b>Download the Android APK</b></a> &nbsp;|&nbsp;
  <a href="#online-1v1"><b>Fight a friend online</b></a>
</p>

<p align="center">
  <img src="docs/attacks.gif" alt="Fights between Charizard, Blastoise, Gengar, Alakazam, Pikachu and Gyarados" width="720">
</p>

## Contents

- [Overview](#overview)
- [By the numbers](#by-the-numbers)
- [A tour of the game](#a-tour-of-the-game)
- [How types work](#how-types-work)
- [Moves and abilities](#moves-and-abilities)
- [Game modes](#game-modes)
- [Online 1v1](#online-1v1)
- [Controls](#controls)
- [Install and run](#install-and-run)
- [Project layout](#project-layout)
- [Credits](#credits)

## Overview

Poké Fighters Z takes the Pokémon data and turns it into a side-view fighter in the style of a Dragon Ball arena brawl. Every one of the 386 Pokémon is playable. A fighter is built from its PokeAPI entry: its types decide what it is strong and weak against, its learnset supplies the special moves you can equip, and its ability becomes an in-fight effect.

The whole game is plain HTML, CSS and JavaScript. There is no build step and no engine. The Android app is a thin WebView wrapper around the same files.

## By the numbers

<p align="center">
  <img src="docs/stats.png" alt="Roster, moves, types, abilities and arenas by the numbers" width="760">
</p>

| | |
| --- | --- |
| Pokémon | 386 (151 Kanto, 100 Johto, 135 Hoenn), 182 of them dual-typed |
| Moves | 341, split into 135 physical, 73 special and 133 status moves |
| Average learnset | about 36 moves per Pokémon |
| Types | 18, including Dark, Steel and Fairy |
| Abilities | 72 distinct abilities |
| Move behaviours | 163 distinct in-fight behaviours that a special move can become |
| Arenas | 28 battle backgrounds |
| Highest base stat total | Mewtwo, Lugia, Ho-Oh and Rayquaza at 680 |

## A tour of the game

<table>
  <tr>
    <td width="50%"><img src="docs/title.jpg" alt="Title screen"><br><sub><b>Title screen.</b> Battle, research, tournament, online, practice and the Move Lab.</sub></td>
    <td width="50%"><img src="docs/menu.jpg" alt="Battle menu"><br><sub><b>Battle menu.</b> Pick both fighters and an arena. The centre panel shows how the type matchup plays out.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/picker.jpg" alt="Pokédex picker"><br><sub><b>Explore all.</b> Browse and search the full roster.</sub></td>
    <td width="50%"><img src="docs/moves.jpg" alt="Move picker"><br><sub><b>Moves.</b> Choose which three special moves your fighter brings.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/arenas.jpg" alt="Arena picker"><br><sub><b>Arenas.</b> 28 backgrounds, each with a preview card.</sub></td>
    <td width="50%"><img src="docs/vs.jpg" alt="Versus splash"><br><sub><b>Versus splash.</b> Types, ability and name for both sides before the bell.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/tournament.jpg" alt="Tournament bracket"><br><sub><b>Tournament.</b> An eight fighter bracket for each type cup, followed by a Gym Leader fight for the badge.</sub></td>
    <td width="50%"><img src="docs/lab.jpg" alt="Move Lab"><br><sub><b>Move Lab.</b> Try any special move alone in the arena with infinite stamina.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/fight2.jpg" alt="A beam clash between two fighters" width="49%">
  <img src="docs/fight3.jpg" alt="A fight in a stormy arena" width="49%">
</p>

## How types work

Type matchups are the heart of the game, and they are not hand written. The chart in [`data/typechart.js`](data/typechart.js) is generated from PokeAPI and covers all 18 types, so a Fairy attack or a Steel defence behaves the way the current games say it should.

<p align="center">
  <img src="docs/type-chart.png" alt="The 18 by 18 type effectiveness chart" width="720">
</p>

How the chart is applied in a fight:

- **Dual types multiply.** An attack is checked against each of the defender's types and the results are multiplied, so a Fire move against Grass and Bug is a double weakness. The matchup is softened so an edge decides a fight without ending it: 1.6x for a weakness, 2.2x for a double weakness, 0.7x and 0.5x for resistances, and 0.25x for an immune type. All offensive bonuses together (type, same-type, crit, buffs, counter hit, whiff punish) are capped at 2.2x.
- **No effect is not zero.** An immunity still lets a sliver of damage through (15 percent) so a fight never becomes unwinnable.
- **Same type attack bonus.** A move that matches one of the attacker's own types gets a 1.15x boost.
- **You can see it coming.** The battle menu previews the matchup, for example "Your hits x1, Their hits x2, HARD FIGHT" for Charizard against Blastoise, and "EASY FIGHT" when you flip it.
- **You can see it land.** A super effective hit throws a large banner in the colour of the attacking type, and weak hits show as "NOT VERY EFFECTIVE".

<p align="center">
  <img src="docs/supereffective.jpg" alt="Blastoise landing a super effective hit on Charizard" width="720"><br>
  <sub>Blastoise against Charizard: Water into Fire.</sub>
</p>

<details>
<summary><b>Strengths and weaknesses of every type</b> (generated from the game's own chart)</summary>

| Type | Hits super effectively | Weak to | Resists | Immune to |
| --- | --- | --- | --- | --- |
| Normal | - | Fighting | - | Ghost |
| Fire | Grass, Ice, Bug, Steel | Water, Ground, Rock | Fire, Grass, Ice, Bug, Steel, Fairy | - |
| Water | Fire, Ground, Rock | Electric, Grass | Fire, Water, Ice, Steel | - |
| Electric | Water, Flying | Ground | Electric, Flying, Steel | - |
| Grass | Water, Ground, Rock | Fire, Ice, Poison, Flying, Bug | Water, Electric, Grass, Ground | - |
| Ice | Grass, Ground, Flying, Dragon | Fire, Fighting, Rock, Steel | Ice | - |
| Fighting | Normal, Ice, Rock, Dark, Steel | Flying, Psychic, Fairy | Bug, Rock, Dark | - |
| Poison | Grass, Fairy | Ground, Psychic | Grass, Fighting, Poison, Bug, Fairy | - |
| Ground | Fire, Electric, Poison, Rock, Steel | Water, Grass, Ice | Poison, Rock | Electric |
| Flying | Grass, Fighting, Bug | Electric, Ice, Rock | Grass, Fighting, Bug | Ground |
| Psychic | Fighting, Poison | Bug, Ghost, Dark | Fighting, Psychic | - |
| Bug | Grass, Psychic, Dark | Fire, Flying, Rock | Grass, Fighting, Ground | - |
| Rock | Fire, Ice, Flying, Bug | Water, Grass, Fighting, Ground, Steel | Normal, Fire, Poison, Flying | - |
| Ghost | Psychic, Ghost | Ghost, Dark | Poison, Bug | Normal, Fighting |
| Dragon | Dragon | Ice, Dragon, Fairy | Fire, Water, Electric, Grass | - |
| Dark | Psychic, Ghost | Fighting, Bug, Fairy | Ghost, Dark | Psychic |
| Steel | Ice, Rock, Fairy | Fire, Fighting, Ground | Normal, Grass, Ice, Flying, Psychic, Bug, Rock, Dragon, Steel, Fairy | Poison |
| Fairy | Fighting, Dragon, Dark | Poison, Steel | Fighting, Bug, Dark | Dragon |

A few things the chart makes obvious: Steel resists ten types and is immune to Poison, Normal attacks never hit anything super effectively, Fighting and Ground each hit five types for double damage, and Grass and Rock are the most fragile defenders with five weaknesses each.

</details>

## Moves and abilities

**Moves.** All 341 moves come from PokeAPI with their type, power, accuracy, PP and class. Each Pokémon can use the moves PokeAPI lists in its learnset. A fighter brings three special moves of your choice (pick them with **Moves**, or try them first in the **Move Lab**) on top of its always-ready basic attacks.

**Move behaviours.** A special move is not just a number. Moves are mapped to one of 163 in-fight behaviours such as a beam, a rain of projectiles, a tornado, a dash, a geyser, a vine whip, a self destruct, a heal or a buff. The behaviour decides how the move travels, how it looks and what extra effect it has, while the move's own type decides what it is strong against.

**Signature moves.** Every one of the 18 types also has two signature moves (36 in all), marked with a gold star in the move picker and the Move Lab. They are bigger, more spectacular specials such as Flame Wheel, Solar Crash, Surf Rush, Gravity Crush, Skyfall Dive or Wish Star, and they rotate into a fighter's move pool like any other type move. Copycat (Ghost) turns the caster into a random Pokémon for 20 seconds with a countdown clock and a power-up; it is purely cosmetic plus the buff, so it stays in sync online. The visuals are in `data/sigfx.js`.

**Range limits.** Every move has a maximum range, so a fighter can no longer stand at the far edge of the arena and spam long-range moves. Ultimate beams reach 700, ranged shots 550, mini beams 550 and specials up to 600 (some, like vines or counters, much less). If the foe is out of range the move still fires but fizzles at its maximum range, and the AI only uses a move when the foe is inside its reach.
 **Damage follows the drawn effect.** Floor and area moves (Earthquake, Sinkhole, Whirlpool and about 65 more) only reach as high as their effect is drawn, so a foe that jumps or hovers above it is missed ("DODGED"). Level beams such as Aqua Lance, Flash Cannon, Thunder Wave and Dragon Breath are drawn along the line to the foe, so they angle up or down at a flying foe and still hit it. Aimed moves draw their effect at the red target marker, which includes the small random aim error, so a miss visibly lands beside the foe. Critical hits, and decent hits now and then, make the struck sprite wobble, flip, spin or drill for a moment (the stun lasts as long as the show), and heavy hits can also throw it in a coin flip or a spin with a trail.

**Abilities.** Each Pokémon's real PokeAPI ability is mapped to an in-fight effect. The name appears next to the fighter in the health bar, for example Blaze on Charizard and Torrent on Blastoise. Anything unmapped falls back to an effect based on the Pokémon's type.

**Arenas.** 28 backgrounds taken from Pokémon Showdown. You choose one before the fight, and weather moves such as Sunny Day and Rain Dance change the battlefield.

## Game modes

| Mode | What it is |
| --- | --- |
| Battle | Choose your fighter, the rival, the arena and the difficulty (Easy, Normal, Hard). Each time you open the fighter page it picks a random fighter you own with three random moves, and a random rival; press MOVES to choose your own. The podium button beside each name opens that Pokémon's record: wins and losses, win rate, streaks, best combo, parries, critical hits, fastest win, favourite moves, results against each type and its last 20 fights (offline fights only). The same button sits on each portrait during a fight and pauses it while you read. |
| Research | Every offline battle pays points, win or lose (more for wins, streaks, flawless and quick KOs, Hard, best of 3 and your first win each day). Spend them to unlock fighters along a tree for each type; you start with 1 to 3 starters. Every Pokémon also earns mastery (four ranks, shown as medals) from the fights you play with it. An evolution needs the earlier stage at Rookie, Adept or Expert, a short evolution trial (one random goal in a 45 s fight against it, no win needed) and, from tier IV, that type's cup badge. A Pokémon with no earlier evolution needs type mastery instead, and legendaries also need 3 cup badges. Signature moves need Adept. A Pokémon starts with the first 4 of its specials free; the others are bought on the Moves screen for 35 to 245 points each, by move strength, and your chosen 3 are remembered. Online battles always have every Pokémon and every move, and Settings has an Unlock all switch and a backup code for your progress. Tapping a Pokémon in the tree shows its Pokédex entry from PokeAPI (category, size, habitat, ability and description). A new mastery rank, a new type rank or an unlocked fighter plays a full-screen rank-up celebration. |
| Tournament | Choose one of 18 type cups or the Open Cup. In a type cup you can only bring a Pokémon of that type, and every opponent is of that type too. You fight through an eight fighter knockout bracket on arenas that suit the type; opponents hit harder each round, you can see your next opponent's types, moves and fighting style, change your own moves between rounds, and pick a perk after every win. Win the bracket and the cup's Gym Leader sends out their ace Pokémon with its strongest moves and extra health. Lose any fight and you are out. Beating the ace earns the cup's badge, with a bronze, silver or gold rim for the lowest difficulty you played on, bonus research points, and medals for a Flawless run, an Underdog win, a Hardcore (Hard difficulty) win, and Master for all 18 cups. Badges, the Hall of Fame and your bracket are saved on the device. The cup picker marks unwon cups as NEW, has a Next New Cup button and difficulty chips, and the Hall of Fame keeps run stats and lets you challenge the ace of any cup you have won. |
| Online 1v1 | Fight a friend on another phone over Wi-Fi. |
| Practice | A training dummy that stands still or guards. |
| Move Lab | A sandbox with infinite stamina for trying every special move. |
| Watch AI fight | Two AI fighters battle it out, handy for seeing a matchup. |

## Online 1v1

<p align="center">
  <img src="docs/lobby.jpg" alt="Online 1v1 lobby on two phones" width="720">
</p>

1. Enter your name (it is required). One player picks **ONLINE 1v1, HOST A ROOM** and shares the 4-letter room code.
2. The other player picks **JOIN A ROOM** and types the code.
3. Each player chooses a Pokémon and moves with **EXPLORE ALL** and **MOVES**. The host picks the arena and the number of rounds, and both players see the same choices.
4. The host presses **FIGHT!**

How it stays smooth and fair:

- **Deterministic lockstep.** Both phones run the same simulation at a fixed 60 ticks per second from the same random seed, and only the controls are sent over the network. Matches do not drift apart, and a periodic state hash check reports any desync.
- **Adaptive input buffer.** The game keeps a few ticks of input buffered and grows the buffer when the Wi-Fi gets jittery, so short hiccups do not freeze the fight.
- **Live link status.** A small pill under the settings gear shows the round trip time, any hitches and the current buffer.
- **Version check.** The lobby compares the game version and a fingerprint of the game files. If they differ, FIGHT stays disabled and the lobby tells the player to update.
- **Wi-Fi only.** Mobile data is not supported. The public PeerJS broker is used to introduce the two phones, so both still need internet access to connect.

## Controls

| Action | Keyboard |
| --- | --- |
| Move | A / D or Left / Right |
| Jump | W, Up or Space |
| Dash | Shift, or double-tap a direction |
| Attacks | J, K, L, O, N, I |
| Grab | G |
| Switch lane | Q (back) / E (front) |
| Pause | P or Esc |

On phones the same actions are on-screen buttons. The in-game **How to Play** screen walks through every move with a replay.

## Install and run

**Android.** Download the APK from the [latest release](https://github.com/amoldalwai/PokeFightersz/releases/latest) and allow installs from unknown sources (it is a debug-signed build). A new release installs over the old one and keeps your data. The main menu has a **CHECK FOR UPDATES** button that compares your version with the latest GitHub release, offers to download it, and lets you choose **LATER**. Online matches need both players on the same version.

**Browser.** Open https://amoldalwai.github.io/PokeFightersz/.

**Run locally.** There is no build step. Serve the folder with any static server, for example `npx serve .`, then open the address it prints. Add `?demo=1` to watch two AI fighters.

## Project layout

| Path | Contents |
| --- | --- |
| `index.html` | Page structure, menus and most of the styling |
| `game.js` | The game: fighters, moves, AI, rendering, menus, tournament |
| `net.js`, `net.css` | Online 1v1 lobby, lockstep networking and the update check |
| `unlock.js` | Research tree, points, mastery ranks, evolution trials and the progress backup |
| `record.js` | The per-Pokémon record screen and its saved statistics |
| `rankup.js` | The full-screen rank-up and new-fighter celebration |
| `detmath.js` | Deterministic math so both phones compute identical fights |
| `data/` | Generated data: `pokedex.js` (stats, types, learnsets, moves), `typechart.js`, `abilities.js`, plus move effect tables |
| `assets/` | Sprites, icons, arena backgrounds, music and sound effects |
| `howto.html` | The interactive how to play guide |
| `docs/` | Screenshots used in this README |

The data files in `data/` are generated from PokeAPI and marked as generated, so they are not meant to be edited by hand.

## Credits

- Pokémon data (stats, types, moves, abilities, learnsets and the type chart) from [PokeAPI](https://pokeapi.co/).
- Animated sprites from the Pokémon Database, and battle backgrounds from Pokémon Showdown.
- Move icons from [game-icons.net](https://game-icons.net/) by Lorc, Delapouite, Skoll, sbed, DarkZaitzev, Willdabeast and other contributors, used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). `data/moveicons.js` is generated from them by `tools/build_moveicons.js`.
- Hit, impact, whoosh and interface sounds in `assets/sfx/` are CC0: [Kenney](https://kenney.nl) (Impact Sounds, Interface Sounds, Sci-fi Sounds, RPG Audio) and the OpenGameArt pack [37 hits/punches](https://opengameart.org/content/37-hitspunches). No attribution is required; they are listed here as thanks. The built-in synthesizer is the fallback when a file is missing.
- Boss trainer sprites in `assets/trainers/` from Pokémon Showdown (`play.pokemonshowdown.com/sprites/trainers`), drawn by the sprite artists credited there. Pokémon and its trainers are trademarks of Nintendo, Game Freak and The Pokémon Company; this is an unofficial fan project.
- Online matchmaking uses [PeerJS](https://peerjs.com/).
- Created by Amol Ashok Dalwai.

Pokémon and all related names are trademarks of Nintendo, Creatures Inc. and Game Freak. This is an unofficial, non-commercial fan project.
