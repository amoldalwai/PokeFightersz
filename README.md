<p align="center">
  <img src="assets/logo.png" alt="Poké Fighters Z" width="380">
</p>

<p align="center">
  A 2D arena fighter for all 493 Pokémon of Generations 1 to 4.<br>
  Real stats, real moves and the real type chart, played in the browser or on Android.
</p>

<p align="center">
  <a href="https://github.com/amoldalwai/PokeFightersz/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/amoldalwai/PokeFightersz?label=release&color=2f7fe0"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platform-web%20%7C%20Android-3450e0">
  <img alt="Roster" src="https://img.shields.io/badge/roster-493%20Pok%C3%A9mon-ffb73a">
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

Poké Fighters Z takes the Pokémon data and turns it into a side-view fighter in the style of a Dragon Ball arena brawl. Every one of the 493 Pokémon is playable. A fighter is built from its PokeAPI entry: its types decide what it is strong and weak against, its learnset supplies the special moves you can equip, and its ability becomes an in-fight effect.

The whole game is plain HTML, CSS and JavaScript. There is no build step and no engine. The Android app is a thin WebView wrapper around the same files.

## By the numbers

<p align="center">
  <img src="docs/stats.png" alt="Roster, moves, types, abilities and arenas by the numbers" width="760">
</p>

| | |
| --- | --- |
| Pokémon | 493 (151 Kanto, 100 Johto, 135 Hoenn, 107 Sinnoh), 235 of them dual-typed |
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

**Signature moves.** Every one of the 18 types also has two signature moves (36 in all), marked with a gold star in the move picker and the Move Lab. They are bigger, more spectacular specials such as Flame Wheel, Solar Crash, Surf Rush, Gravity Crush, Skyfall Dive or Wish Star, and they rotate into a fighter's move pool like any other type move. Copycat (Ghost) turns the caster into a random Pokémon for 20 seconds with a countdown clock and a power-up: the caster gets that Pokémon's animated look and fights with its moves (its melee, its shot, its ult and 3 random specials from its own pool), then its own moves return. The roll is drawn from the seeded generator, so it stays in sync online. The visuals are in `data/sigfx.js`.

**Clone and grabs.** Mirror Image and the other decoy moves spawn a second, fully animated copy of the Pokémon that always faces the foe, shoots with its firing pose and flinches on each of the 3 shots it absorbs. The grab, lift and smash moves (Tidal Hand and the other hands, Vine Hoist) never miss by a random aim error any more: a hand grabs where the foe stood when the grab was committed, pulls it in, lifts it and slams it under the hand. The basic ranged shot in its sprite look (the glowing twin helix) fires one bigger projectile carrying the damage of all the shots instead of three or four small ones.

**Type specials.** Every type also has three type specials (54 in all): a ranged, an area and a close one, such as Flame Serpent, Geyser Line, Hex Mark, Place Swap or Hydraulic Press. Each Pokémon gets exactly one of its type's trio as an extra move (special attackers the ranged one, physical ones the close one, the rest the area one), and some dual types get a second from their other type. They are marked with the gold star like signature moves. Their rules include new mechanics: counters, pins and holds, lifting and sinking, dragging and carrying, defence down, charm, stolen power-ups, delayed hex marks and swapping places. The art is generated by `tools/build_specfx.js` from the mockups into `data/specfx.js`.

**Hyper Beam limit.** A fighter gets 4 beams a match, and the strongest (base stat total 580 or more) 3. Settings, Gameplay can set it to 2 or 3 for the strongest and one less for the rest. The dots on the beam button show how many are left.

**Spam fatigue.** A long-range move (the ranged shot, long-range specials, the beam) cast more than 6 times in a short while loses 12% damage per extra cast, down to half (WEARY). Each cast wears off after about 3 s, so mixing moves keeps full power. It can be switched off in Settings (Move fatigue). The AI avoids a move it has tired out.

**Telegraphs.** A move that lands where the foe was standing shows a red danger zone on the floor and a DODGE bar over the attacker until it lands, so stepping out of the zone avoids it. Rushes show chevrons on the floor. Position, rain and cloud moves hit x2 the second time and x3 the third time they land in a round.

**Range limits.** Every move has a maximum range, so a fighter can no longer stand at the far edge of the arena and spam long-range moves. Ultimate beams reach 700, ranged shots 550, mini beams 550 and specials up to 600 (some, like vines or counters, much less). If the foe is out of range the move still fires but fizzles at its maximum range, and the AI only uses a move when the foe is inside its reach.
 **Damage follows the drawn effect.** Floor and area moves (Earthquake, Sinkhole, Whirlpool and about 65 more) only reach as high as their effect is drawn, so a foe that jumps or hovers above it is missed ("DODGED"). Level beams such as Aqua Lance, Flash Cannon, Thunder Wave and Dragon Breath are drawn along the line to the foe, so they angle up or down at a flying foe and still hit it. Aimed moves draw their effect at the red target marker, which includes the small random aim error, so a miss visibly lands beside the foe. Critical hits, and decent hits now and then, make the struck sprite wobble, flip, spin or drill for a moment (the stun lasts as long as the show), and heavy hits can also throw it in a coin flip or a spin with a trail.

**Abilities.** Each Pokémon's real PokeAPI ability is mapped to an in-fight effect. The name appears next to the fighter in the health bar, for example Blaze on Charizard and Torrent on Blastoise. Anything unmapped falls back to an effect based on the Pokémon's type. An ability is a burst: press the ability button (R on keyboard) once per round to get the amplified effect for 35, 60 or 80 seconds (Settings, Gameplay), at a cost of 30 KI. Pick the ability in the new ABILITY tab of MOVES: a Pokémon's own is free, the others are bought with points (strong ones also need ADEPT mastery). The AI uses its own once it is hurt. In the Move Lab the ability stays on. Now and then a jab pops the foe straight up and every big hit bounces it three times. Settings, Gameplay has a Camera zoom (Wide, Normal, Close, Auto) so small Pokémon such as Mankey are easier to see.

**Smart AI.** The computer fights with a plan instead of only rolling dice. It punishes a missed attack, keeps the pressure after a hit with a string (jab, jab, then a special or a grab against a player who guards a lot) that cancels as soon as the last move lands, answers a hit by guarding or dashing away, takes bigger risks under 28% health, remembers your last moves and reacts to the pattern it has seen (it dashes through a shot it expects, steps out of a swing to punish the miss), and now and then parries a swing it sees start. Its style (rusher, zoner, counter and so on) now leans toward what the Pokémon's own stats are good at. Difficulty sets how well it reads, how often it slips and how often it parries. Settings, Smart AI switches it off (the old dice-roll AI). Offline fights only.

**Poses and cut-ins.** Each blow of a combo special (Mega Punch, Karate Chop, Fury Swipes and the rest) shows a different strike pose from the Pokémon's own sprites. When two shots or two beams meet, both fighters brace in a strike pose and a ring split into the two types' colours spreads from the clash. The big cut-in (speed lines, a banner in the attacker's type colour and a large cast pose) is rare: the ultimate beam gets it as a finisher (the foe is low enough for the beam to knock it out), a comeback (under 35% health) or the first beam of a fight, and any other special gets it on a lucky roll (about 12%, at most twice a round and never within 25 s of the last). Offline fights only, because it pauses the game.

**Arenas.** 28 backgrounds taken from Pokémon Showdown. You choose one before the fight, and weather moves such as Sunny Day and Rain Dance change the battlefield.

## Game modes

| Mode | What it is |
| --- | --- |
| Battle | Choose your fighter, the rival, the arena and the difficulty (Easy, Normal, Hard). Each time you open the fighter page it picks a random fighter you own with three random moves, and a random rival; press MOVES to choose your own. The podium button beside each name opens that Pokémon's record: wins and losses, win rate, streaks, best combo, parries, critical hits, fastest win, favourite moves, results against each type and its last 20 fights (offline fights only). The same button sits on each portrait during a fight and pauses it while you read. |
| Research | Every offline battle pays points, win or lose (more for wins, streaks, flawless and quick KOs, Hard, best of 3 and your first win each day). Spend them to unlock fighters along a tree for each type; you start with 1 to 3 starters. Every Pokémon also earns mastery (four ranks, shown as medals) from the fights you play with it. An evolution needs the earlier stage at Rookie, Adept or Expert, a short evolution trial (one random goal in a 45 s fight against it, no win needed) and, from tier IV, that type's cup badge. A Pokémon with no earlier evolution needs type mastery instead, and legendaries also need 3 cup badges. Signature moves need Adept. A Pokémon starts with the first 4 of its specials free; the others are bought on the Moves screen for 35 to 245 points each, by move strength, and your chosen 3 are remembered. Online battles always have every Pokémon and every move, and Settings has an Unlock all switch and a backup code for your progress. Tapping a Pokémon in the tree shows its Pokédex entry from PokeAPI (category, size, habitat, ability and description). A new mastery rank, a new type rank or an unlocked fighter plays a full-screen rank-up celebration. |
| Tournament | Choose one of 18 type cups or the Open Cup. In a type cup you can only bring a Pokémon of that type, and every opponent is of that type too. You fight through an eight fighter knockout bracket on arenas that suit the type; opponents hit harder each round, you can see your next opponent's types, moves and fighting style, change your own moves between rounds, and pick a perk after every win. Win the bracket and the cup's Gym Leader sends out their ace Pokémon with its strongest moves and extra health. Lose any fight and you are out. Beating the ace earns the cup's badge, with a bronze, silver or gold rim for the lowest difficulty you played on, bonus research points, and medals for a Flawless run, an Underdog win, a Hardcore (Hard difficulty) win, and Master for all 18 cups. Badges, the Hall of Fame and your bracket are saved on the device. The cup picker marks unwon cups as NEW, has a Next New Cup button and difficulty chips, and the Hall of Fame keeps run stats and lets you challenge the ace of any cup you have won. |
| Online 1v1 | Fight a friend on another phone over Wi-Fi. |
| Challenges | Single fights with their own rules, plus Survival Waves. Pick the level and the arena (Random by default, or any built-in arena or one of your own maps); Survival Waves with Event maps uses the event arenas instead. |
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
| Ability burst | R |
| Switch lane | Q (back) / E (front) |
| Charged hit (breaks a guard) | Hold J, then let go |
| Dive kick | S or Down + J in the air |
| Sweep / push finisher | Hold down / forward on the last hit of a combo |
| Quick get-up | Jump as you land from a knockdown |
| Pause | P or Esc |

On phones the same actions are on-screen buttons. The in-game **How to Play** screen walks through every move with a replay.

A press that comes a moment too early still counts, a lane change at the last moment is a **perfect dodge** (the next hit is stronger), and attacking during a dash is a running strike. Flyers stay on the ground by default, and heavy Pokémon shake the screen when they land.

**Use stats to change behaviour** (Settings, Gameplay; off by default, online matches use the host's choice). Speed and weight give every Pokémon a body class: Featherweight (double dash, 4-hit combo), Speedster (dashes out of attacks), All-rounder, Bruiser (wears down guards) and Titan (light hits do not stop it). Defense and Sp. Def reduce damage, height changes reach, heavier ones dodge later, and dashes change: shoulder charge (heavy), ghost dash (Ghost) and pounce (four-legged).

## Install and run

**Android.** Download the APK from the [latest release](https://github.com/amoldalwai/PokeFightersz/releases/latest) and allow installs from unknown sources (it is a debug-signed build). A new release installs over the old one and keeps your data. The main menu has a **CHECK FOR UPDATES** button that compares your version with the latest GitHub release, offers to download it, and lets you choose **LATER**. Online matches need both players on the same version.

**Browser.** Open https://amoldalwai.github.io/PokeFightersz/.

**Run locally.** There is no build step. Serve the folder with any static server, for example `npx serve .`, then open the address it prints. Add `?demo=1` to watch two AI fighters.

## Project layout

| Path | Contents |
| --- | --- |
| `index.html` | Page structure, menus and most of the styling |
| `game.js` | The game: fighters, moves, AI, rendering, menus, tournament |
| `body.js` | Body classes, special dashes, perfect dodge, charged hit, dive kick, finishers, quick get-up and the landing stomp |
| `impacts.js` | Craters, broken ground, cracks and pebbles from `assets/fx/`, left by heavy hits, heavy landings and moves from the ground; rolling attacks throw stones. Settings hold on/off, size, colour, fade time (3 to 40 s) and whether marks stay all match |
| `anime.js` | Settings, Audio, Enable Anime Sound: a Pokémon says its name on cut-ins, the ultimate and winning, and roars on specials, and now and then when hurt by a critical. The clips are in `assets/anime/`, built by `tools/build_anime.js` from a local folder |
| `net.js`, `net.css` | Online 1v1 lobby, lockstep networking and the update check |
| `unlock.js` | Research tree, points, mastery ranks, evolution trials and the progress backup |
| `record.js` | The per-Pokémon record screen and its saved statistics |
| `rankup.js` | The full-screen rank-up and new-fighter celebration |
| `mymusic.js` | Settings, Audio, My songs: audio files the player imports (copied into the app's own storage), played in menus and/or battles, shuffled or one chosen song |
| `detmath.js` | Deterministic math so both phones compute identical fights |
| `movesfx.js` | Settings, Audio, Allow SFX sound and SFX sound volume: each move plays its own clip once, only while the move is active (long ones are cut at 3 s with a fade, and it starts again when a cut-in ends). Status, stat, hit, faint, ball, berry and flee sounds use the same switch. `data/movesfx.js` and `assets/movesfx/` are built by `tools/build_movesfx.js` |
| `data/` | Generated data: `pokedex.js` (stats, types, learnsets, moves), `typechart.js`, `abilities.js`, plus move effect tables (specfx.js holds the type specials) |
| `assets/` | Sprites, icons, arena backgrounds, music and sound effects |
| `howto.html` | The interactive how to play guide |
| `docs/` | Screenshots used in this README |

The data files in `data/` are generated from PokeAPI and marked as generated, so they are not meant to be edited by hand.

## Adding Gen 4

`tools/build_gen4.js` (stats, moves, abilities, Pokédex text, research tree, Open World roster) and `tools/build_gen4_assets.py` (sprites, Black/White strips, PMD sheets) build #387 to 493 and leave #1 to 386 as they were. Gen 4 has no Emerald sprites, so its hit pose is the Diamond/Pearl one. The animated sheets, pose fit, extra sprites, walk frames and move sounds come from the same tools as before.

## Open World

**OPEN WORLD** on the title screen starts a generated 280 x 210 tile map (`world.js`, saved as `pf_world`, so CONTINUE rebuilds the same map from its seed). It has 14 towns joined by roads (healing house, shop, quest board, villagers who go home at night, travellers, trainers who challenge you), plus ponds, caves, burrows and trees that each hold their own Pokémon. Rats and bats come out of caves and burrows, fish swim in ponds and the sea (stand on the shore and press A to fish), and grass and bug types sit in trees (stand under one and press A to shake it down). Wild Pokémon can hurt you: you can fight, throw a ball, feed a berry or run, and blacking out costs some coins. From 22:00 to 04:30 ghost Pokémon drift through the whole map, through trees and rocks, and only the towns keep them out. The Nurse can fast-travel you to any town you have visited. A fight is the game's own 1v1 match (a challenge mode, `CHL.startWorld` in `challenges.js`) and you return to the world after it. Phone controls are a floating thumb stick on the left and the A, RUN and POT buttons on the right; on a PC use WASD or the arrows, E or Space, Q and M. Roster and habitats are in `data/worldroster.js`. The pause menu has a **Pok\u00e9dex** (seen and caught, with each species' habitat), a **waypoint** arrow to any town you have visited, and lets you tap a Pok\u00e9mon you caught to walk behind you (it also becomes your fighter if you own it). Fights use an arena that matches the place and the hour (caves, ice, desert, sea, towns, night), quests include catching a type, fishing, discovering towns and winning at night, and snow, desert sand and swamp fog drift over their biomes.

**Catching unlocks fighters.** A caught Pokémon is unlocked as a fighter for the whole game (a catch you already own pays Research points instead: 20 common, 40 uncommon, 90 rare, up to 400 for a legendary). It is meant to be a grind: a plain Poké Ball catches a common species 12% of the time, an uncommon one 6% and a rare one 2.5%, and a failed throw can make it flee for good (15% to 35%, higher for rarer ones). Beating it first doubles the chance and a berry adds 50%. Great Balls (x1.5, 60 coins) and Ultra Balls (x2.2, 150 coins, only in every third town and from the travelling merchant) stack on top, and each ball button shows its exact chance. Pokémon that have no habitat in the roster appear as **rare wanderers**: one at a time, at a random moment every 7 to 15 minutes, somewhere that suits their type (the message gives a direction, and a blinking marker shows up on the minimap when you are close). They are harder still (2.5% down to 0.4% for legendaries) and leave after a few minutes.

## Credits

- Pokémon data (stats, types, moves, abilities, learnsets and the type chart) from [PokeAPI](https://pokeapi.co/).
- Animated sprites from the Pokémon Database, and battle backgrounds from Pokémon Showdown.
- The animated 3D back sprites in `assets/aniback/` are from Pokémon Showdown (`play.pokemonshowdown.com/sprites/ani-back`), drawn by the sprite artists credited there. The 3D sprite option uses them for strikes, dashes and the cut-out pose, and with **Mixed poses** on it also borrows the 2D hit, cast and knockdown poses that fit each Pokémon (`data/posefit.js`, generated by `tools/build_posefit.html`).
- The animated attack sprites in `assets/anim/` are the animated Pokémon sprites of Pokémon HeartGold/SoulSilver, Platinum, Diamond/Pearl and Emerald (including the Emerald back view) from the [PokeAPI sprites](https://github.com/PokeAPI/sprites) repository, repacked by `tools/build_animsheets.js` into lossless WebP sheets with `data/animsheets.js` as their frame table. The **Animated attacks** setting makes specials play them, one set per attack in turn.
- Move icons and the icon-based move art (Haunting, Coffin Drop, Soul Lantern, Shadow Reach, Hex Mark, Red Eye Ambush, Mind Lock, Time Warp, Toxic Cauldron, Fairy Ring, Crunch, Viper Jaws; built from `mockups/sp_v3_h.js` into `data/specfx.js`) from [game-icons.net](https://game-icons.net/) by Lorc, Delapouite, Skoll, sbed, DarkZaitzev, Willdabeast and other contributors, used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). `data/moveicons.js` is generated from them by `tools/build_moveicons.js`.
- Hit, impact, whoosh and interface sounds in `assets/sfx/` are CC0: [Kenney](https://kenney.nl) (Impact Sounds, Interface Sounds, Sci-fi Sounds, RPG Audio) and the OpenGameArt pack [37 hits/punches](https://opengameart.org/content/37-hitspunches). No attribution is required; they are listed here as thanks. The built-in synthesizer is the fallback when a file is missing.
- The move sounds in `assets/movesfx/` are the attack sound effects of Pokémon X and Y, owned by Nintendo, Game Freak and The Pokémon Company.
- Boss trainer sprites in `assets/trainers/` from Pokémon Showdown (`play.pokemonshowdown.com/sprites/trainers`), drawn by the sprite artists credited there. Pokémon and its trainers are trademarks of Nintendo, Game Freak and The Pokémon Company; this is an unofficial fan project.
- The extra 2D poses in `assets/xs/` (451 of the 493 Pokémon; FusionDex has none for 42 from Gen 4, `data/extrasprites.js`) are fan-drawn sprites from the gallery pages of [FusionDex](https://www.fusiondex.org/), packed by `tools/fetch_extrasprites.js` and `tools/build_extrasprites.py`. The artists are listed in `assets/xs/credits.txt`. The **Extra sprites** setting (6, 10, 15, 20 or All per Pokémon, a new random set each fight) mixes them into strikes, casts and hits in the 2D style. **Sort sprites** (Settings) opens a swipe screen where you drop each sprite into a category (strike, cast, hurt, knockdown, jump, fly, wings open, guard, charge, stand, dash, any) or reject it; it saves as you go (`pf_xsort`), applies to the next fight, and can be restored to the default at any time. Sprites you skip or leave unsorted stay random.
- Walk frames: Pokémon walk through three of those sprites (`data/walk.js`, picked by `tools/build_walk.py`, which scores artist, colour and shape match so the steps look alike), cycled A-B-C-B in step with the hop. A Pokémon gets a second set of other frames as a variation when those are similar enough too, and a fighter takes a different one of its sets (up to three) each time it starts walking or turns round. 2D style only; legless or floating Pokémon and ones without a good match keep the old hop and tilt. The **Flyers stay on the ground** setting (off by default, single player only) makes flying types walk instead of take off.
- Online matchmaking uses [PeerJS](https://peerjs.com/).
- The Open World walk sheets in `assets/world/pmd8/` (488 Pokémon, 8 directions, `data/pmd8.js`) are from [PMD SpriteCollab](https://github.com/PMDCollab/SpriteCollab); the sprite artists are credited in that repository. The town, building and character art in `assets/world/` was generated by the author.
- Created by Amol Ashok Dalwai.

Pokémon and all related names are trademarks of Nintendo, Creatures Inc. and Game Freak. This is an unofficial, non-commercial fan project.
