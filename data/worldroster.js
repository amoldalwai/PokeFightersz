// [id, name, habitats, time, temper, damage, speed, rarity weight, difficulty]
// habitats: lower case = open ground (b beach, g grass, f forest, d desert, s snow, m swamp, r mountain)
//           upper case = a den (C cave, B burrow, T tree, P pond, S sea)
const ROSTER_RAW = [
  // rats, diggers and cave dwellers
  [19, 'Rattata', 'g f B C', 'any', 'aggressive', 8, 150, 10, 'Easy'], [20, 'Raticate', 'B C', 'any', 'aggressive', 13, 160, 3, 'Normal'], [161, 'Sentret', 'g B', 'day', 'neutral', 6, 130, 9, 'Easy'], [162, 'Furret', 'B', 'day', 'neutral', 10, 160, 3, 'Normal'],
  [263, 'Zigzagoon', 'g B', 'any', 'neutral', 6, 150, 9, 'Easy'], [264, 'Linoone', 'B', 'any', 'aggressive', 12, 175, 3, 'Normal'], [261, 'Poochyena', 'g f', 'night', 'aggressive', 8, 150, 8, 'Easy'],
  [27, 'Sandshrew', 'd B', 'any', 'aggressive', 9, 140, 10, 'Easy'], [28, 'Sandslash', 'd B', 'any', 'aggressive', 14, 150, 3, 'Normal'], [50, 'Diglett', 'd B C', 'any', 'timid', 5, 150, 8, 'Easy'], [51, 'Dugtrio', 'B C', 'any', 'aggressive', 12, 190, 2, 'Normal'], [328, 'Trapinch', 'd B', 'any', 'neutral', 9, 100, 6, 'Normal'],
  [41, 'Zubat', 'C r', 'night', 'aggressive', 8, 170, 10, 'Easy'], [42, 'Golbat', 'C', 'night', 'aggressive', 14, 190, 2, 'Normal'], [74, 'Geodude', 'r C', 'any', 'aggressive', 14, 110, 9, 'Normal'], [75, 'Graveler', 'C', 'any', 'aggressive', 18, 100, 3, 'Hard'],
  [95, 'Onix', 'r C', 'any', 'aggressive', 22, 100, 2, 'Hard'], [66, 'Machop', 'r C', 'any', 'neutral', 12, 120, 6, 'Normal'], [56, 'Mankey', 'r f', 'any', 'aggressive', 10, 170, 6, 'Normal'], [35, 'Clefairy', 'C r', 'night', 'neutral', 7, 100, 4, 'Normal'],
  [46, 'Paras', 'C f T', 'any', 'neutral', 7, 80, 6, 'Easy'], [304, 'Aron', 'r C', 'any', 'neutral', 10, 100, 6, 'Normal'], [92, 'Gastly', 'C m G', 'night', 'aggressive', 10, 130, 5, 'Normal'], [353, 'Shuppet', 'C G', 'night', 'aggressive', 9, 120, 4, 'Normal'],
  // desert and mountain
  [104, 'Cubone', 'd C', 'night', 'neutral', 10, 110, 6, 'Normal'], [105, 'Marowak', 'd', 'night', 'aggressive', 14, 130, 2, 'Hard'], [111, 'Rhyhorn', 'd r', 'any', 'aggressive', 18, 150, 3, 'Hard'], [343, 'Baltoy', 'd', 'any', 'neutral', 8, 90, 6, 'Easy'],
  [331, 'Cacnea', 'd', 'any', 'aggressive', 10, 100, 6, 'Normal'], [322, 'Numel', 'd', 'any', 'neutral', 9, 90, 6, 'Easy'], [4, 'Charmander', 'd r', 'any', 'neutral', 9, 110, 4, 'Normal'],
  // grassland
  [16, 'Pidgey', 'g T', 'day', 'neutral', 6, 120, 10, 'Easy'], [17, 'Pidgeotto', 'T', 'day', 'aggressive', 12, 170, 2, 'Normal'], [52, 'Meowth', 'g b', 'night', 'aggressive', 9, 160, 8, 'Easy'], [39, 'Jigglypuff', 'g', 'night', 'neutral', 6, 90, 5, 'Normal'],
  [63, 'Abra', 'g', 'any', 'timid', 4, 190, 3, 'Normal'], [77, 'Ponyta', 'g d', 'day', 'timid', 10, 200, 4, 'Normal'], [58, 'Growlithe', 'g d', 'any', 'aggressive', 12, 165, 5, 'Normal'], [84, 'Doduo', 'g', 'day', 'neutral', 9, 150, 6, 'Normal'],
  [128, 'Tauros', 'g', 'day', 'aggressive', 20, 200, 1, 'Hard'], [115, 'Kangaskhan', 'g', 'day', 'neutral', 20, 110, 1, 'Hard'], [133, 'Eevee', 'g f', 'any', 'neutral', 8, 150, 3, 'Normal'], [179, 'Mareep', 'g', 'any', 'neutral', 6, 100, 7, 'Easy'],
  [187, 'Hoppip', 'g', 'day', 'timid', 3, 110, 8, 'Easy'], [191, 'Sunkern', 'g', 'day', 'timid', 3, 80, 7, 'Easy'], [209, 'Snubbull', 'g', 'any', 'neutral', 8, 100, 5, 'Normal'], [300, 'Skitty', 'g', 'any', 'neutral', 6, 130, 6, 'Easy'],
  [309, 'Electrike', 'g', 'any', 'aggressive', 8, 170, 5, 'Normal'], [327, 'Spinda', 'g', 'any', 'neutral', 6, 90, 5, 'Normal'], [23, 'Ekans', 'g', 'any', 'aggressive', 8, 130, 7, 'Easy'], [37, 'Vulpix', 'g', 'any', 'neutral', 8, 120, 4, 'Normal'],
  // forest and trees (grass and bug types live up in the branches)
  [1, 'Bulbasaur', 'f', 'any', 'neutral', 8, 100, 4, 'Normal'], [10, 'Caterpie', 'T f', 'day', 'timid', 3, 100, 9, 'Easy'], [11, 'Metapod', 'T', 'any', 'timid', 2, 60, 3, 'Easy'], [13, 'Weedle', 'T f', 'any', 'aggressive', 7, 140, 8, 'Easy'],
  [14, 'Kakuna', 'T', 'any', 'aggressive', 5, 60, 3, 'Easy'], [12, 'Butterfree', 'T', 'day', 'timid', 8, 170, 2, 'Normal'], [21, 'Spearow', 'T g', 'day', 'aggressive', 10, 165, 8, 'Easy'], [69, 'Bellsprout', 'T f', 'any', 'neutral', 6, 90, 9, 'Easy'],
  [102, 'Exeggcute', 'T f', 'any', 'neutral', 8, 70, 5, 'Normal'], [43, 'Oddish', 'g f m T', 'night', 'neutral', 5, 90, 9, 'Easy'], [163, 'Hoothoot', 'T', 'night', 'neutral', 6, 100, 8, 'Easy'], [165, 'Ledyba', 'T', 'day', 'timid', 4, 120, 7, 'Easy'],
  [167, 'Spinarak', 'T', 'night', 'aggressive', 7, 110, 7, 'Easy'], [204, 'Pineco', 'T', 'any', 'neutral', 7, 60, 6, 'Easy'], [273, 'Seedot', 'T f', 'any', 'neutral', 6, 100, 8, 'Easy'], [276, 'Taillow', 'T', 'day', 'aggressive', 9, 190, 6, 'Normal'],
  [285, 'Shroomish', 'f', 'any', 'timid', 5, 80, 7, 'Easy'], [265, 'Wurmple', 'T f', 'day', 'timid', 3, 90, 9, 'Easy'], [25, 'Pikachu', 'f T', 'day', 'neutral', 10, 170, 3, 'Normal'], [143, 'Snorlax', 'f g', 'any', 'neutral', 26, 70, 1, 'Hard'],
  [216, 'Teddiursa', 'f', 'any', 'neutral', 8, 110, 5, 'Normal'], [190, 'Aipom', 'T', 'day', 'neutral', 8, 150, 5, 'Normal'], [198, 'Murkrow', 'T', 'night', 'aggressive', 9, 170, 4, 'Normal'],
  // snow
  [86, 'Seel', 's S', 'any', 'neutral', 8, 100, 8, 'Normal'], [87, 'Dewgong', 'S s', 'any', 'neutral', 14, 110, 2, 'Hard'], [124, 'Jynx', 's', 'night', 'aggressive', 13, 140, 3, 'Hard'], [215, 'Sneasel', 's', 'night', 'aggressive', 12, 180, 4, 'Normal'],
  [220, 'Swinub', 's', 'any', 'timid', 5, 100, 8, 'Easy'], [361, 'Snorunt', 's', 'any', 'neutral', 7, 100, 7, 'Easy'], [363, 'Spheal', 's S', 'any', 'neutral', 7, 80, 6, 'Easy'],
  // swamp
  [88, 'Grimer', 'm', 'any', 'aggressive', 11, 90, 9, 'Normal'], [109, 'Koffing', 'm', 'any', 'neutral', 9, 90, 8, 'Normal'], [316, 'Gulpin', 'm', 'any', 'neutral', 6, 70, 7, 'Easy'], [194, 'Wooper', 'm P', 'any', 'neutral', 6, 90, 8, 'Easy'], [195, 'Quagsire', 'm P', 'any', 'neutral', 12, 90, 2, 'Normal'],
  // ponds
  [129, 'Magikarp', 'P S', 'any', 'timid', 1, 90, 10, 'Easy'], [118, 'Goldeen', 'P', 'any', 'timid', 3, 110, 8, 'Easy'], [60, 'Poliwag', 'P m', 'any', 'timid', 4, 110, 8, 'Easy'], [61, 'Poliwhirl', 'P', 'any', 'neutral', 9, 110, 3, 'Normal'],
  [54, 'Psyduck', 'P b', 'any', 'neutral', 6, 100, 8, 'Easy'], [183, 'Marill', 'P', 'any', 'neutral', 6, 100, 7, 'Easy'], [270, 'Lotad', 'P', 'any', 'timid', 4, 90, 7, 'Easy'], [283, 'Surskit', 'P', 'day', 'timid', 4, 140, 6, 'Easy'],
  [339, 'Barboach', 'P', 'any', 'timid', 4, 100, 6, 'Easy'], [341, 'Corphish', 'P', 'any', 'aggressive', 9, 100, 5, 'Normal'], [119, 'Seaking', 'P', 'any', 'neutral', 11, 120, 2, 'Normal'], [349, 'Feebas', 'P', 'any', 'timid', 1, 80, 1, 'Easy'],
  [130, 'Gyarados', 'P S', 'any', 'aggressive', 24, 170, 1, 'Hard'], [79, 'Slowpoke', 'P b', 'any', 'neutral', 7, 60, 6, 'Easy'], [7, 'Squirtle', 'P b', 'any', 'neutral', 8, 110, 4, 'Normal'],
  // the sea and the beach
  [72, 'Tentacool', 'S', 'any', 'aggressive', 8, 110, 9, 'Easy'], [120, 'Staryu', 'S b', 'night', 'neutral', 7, 120, 6, 'Easy'], [116, 'Horsea', 'S', 'any', 'timid', 5, 110, 7, 'Easy'], [90, 'Shellder', 'S b', 'any', 'neutral', 7, 60, 7, 'Easy'],
  [98, 'Krabby', 'S b', 'any', 'aggressive', 8, 120, 8, 'Easy'], [131, 'Lapras', 'S', 'any', 'neutral', 20, 110, 1, 'Hard'], [170, 'Chinchou', 'S', 'night', 'neutral', 6, 100, 6, 'Easy'], [211, 'Qwilfish', 'S', 'any', 'aggressive', 9, 120, 4, 'Normal'],
  [222, 'Corsola', 'S b', 'any', 'neutral', 7, 70, 5, 'Easy'], [223, 'Remoraid', 'S', 'any', 'timid', 4, 120, 6, 'Easy'], [318, 'Carvanha', 'S', 'any', 'aggressive', 9, 160, 5, 'Normal'], [320, 'Wailmer', 'S', 'any', 'neutral', 15, 80, 2, 'Normal'],
  [370, 'Luvdisc', 'S', 'any', 'timid', 3, 150, 5, 'Easy'], [366, 'Clamperl', 'S b', 'any', 'neutral', 6, 50, 4, 'Easy'], [278, 'Wingull', 'b S', 'day', 'neutral', 6, 170, 8, 'Easy'],
  // ghost hour: these roam the whole map between 22:00 and 04:30 and pass through trees and rocks
  [93, 'Haunter', 'G', 'night', 'aggressive', 14, 120, 4, 'Normal'], [94, 'Gengar', 'G', 'night', 'aggressive', 20, 150, 1, 'Hard'], [200, 'Misdreavus', 'G', 'night', 'aggressive', 10, 140, 5, 'Normal'], [354, 'Banette', 'G', 'night', 'aggressive', 14, 130, 2, 'Normal'],
  [355, 'Duskull', 'G', 'night', 'aggressive', 9, 110, 5, 'Normal'], [356, 'Dusclops', 'G', 'night', 'aggressive', 14, 100, 2, 'Hard'], [302, 'Sableye', 'G C', 'night', 'neutral', 10, 110, 3, 'Normal'], [292, 'Shedinja', 'G', 'night', 'aggressive', 12, 100, 1, 'Hard']
];
