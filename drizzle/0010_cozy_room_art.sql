-- New cozy-room art (art/cozy-room, imported by scripts/import-art.py): every item level is
-- a sprite drawn at its own placement (item_sprite). Props on furniture (parent_id) are shifted
-- per parent level (offsets), so they stay on the surface when the furniture is upgraded.
-- The old demo items are removed, so everyone starts with an empty room.
DELETE FROM `owned_item`;
--> statement-breakpoint
DELETE FROM `item`;
--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `layer_url`;
--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `layer_url_2`;
--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `layer_url_3`;
--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `box_x`;
--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `box_y`;
--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `box_w`;
--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `box_h`;
--> statement-breakpoint
CREATE TABLE `item_sprite` (
	`item_id` text NOT NULL REFERENCES `item`(`id`) ON DELETE cascade,
	`level` integer NOT NULL,
	`url` text NOT NULL,
	`x` integer NOT NULL,
	`y` integer NOT NULL,
	`w` integer NOT NULL,
	`h` integer NOT NULL,
	`offsets` text,
	PRIMARY KEY(`item_id`, `level`)
);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('fireplace', 'Fireplace', 'A crackling stone fireplace that keeps the whole cabin warm.', 45, 'floor', 10200, NULL, NULL, NULL, 0);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('bookshelf', 'Bookshelf', 'Room for every story you love – and a few plants on top.', 30, 'floor', 10100, NULL, NULL, NULL, 1);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('bed', 'Bed', 'A snug wooden bed with soft pillows. Mochi naps here.', 45, 'floor', 10400, NULL, NULL, NULL, 2);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('table', 'Writing desk', 'A sturdy desk for letters, books and a warm drink.', 25, 'floor', 10700, NULL, NULL, NULL, 3);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('chair', 'Chair', 'Pull up a seat at the desk – it gets comfier with every upgrade.', 20, 'floor', 10600, NULL, NULL, NULL, 4);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('nightstand', 'Nightstand', 'A little wooden nightstand for beside the bed.', 18, 'floor', 10500, NULL, NULL, NULL, 5);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('rug', 'Woven rug', 'A soft woven rug with a warm diamond pattern.', 20, 'rug', 5000, NULL, NULL, NULL, 6);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('potted-plant', 'Floor plant', 'A leafy friend in a painted pot.', 15, 'floor', 10704, NULL, NULL, NULL, 7);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('record-player', 'Record player', 'A terracotta turntable on its own little table. Put on a vinyl from the NGOs you support.', 30, 'floor', 10300, NULL, NULL, NULL, 8);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('book', 'Book', 'A good book for the desk. Upgrade it to open it up.', 8, 'floor', 10710, 'table', NULL, NULL, 9);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('hanging-plant-right', 'Hanging plant', 'A trailing plant in a hanging pot on the right wall.', 15, 'wall', 110, NULL, NULL, NULL, 10);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('frame-botanical', 'Wildflower print', 'A botanical print of a meadow flower. Upgrade it into a little gallery of wild places.', 15, 'wall', 180, NULL, 'nabu', 3, 11);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('frame-landscape', 'Landscape painting', 'Rolling hills under a clear sky. Upgrade it into a little gallery wall with a clock.', 20, 'wall', 170, NULL, 'ocean-cleanup', 3, 12);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('mug', 'Cocoa mug', 'A warm mug of cocoa for the desk. Nobody should go hungry.', 12, 'floor', 10720, 'table', 'tafel', 3, 13);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('bedside-lamp', 'Bedside lamp', 'A warm light for long night shifts – care that never sleeps.', 25, 'floor', 10510, 'nightstand', 'msf', 5, 14);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('hanging-plant-left', 'Jungle hanging plant', 'A lush trailing plant for everyone who protects the forests.', 25, 'wall', 100, NULL, 'wwf', 5, 15);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('pen-cup', 'Pencil cup', 'Pencils for homework and drawings – every child deserves to learn.', 15, 'floor', 10740, 'table', 'unicef', 5, 16);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('garland', 'Mantel garland', 'A festive garland that brings everyone together.', 30, 'floor', 10220, 'fireplace', 'aktion-mensch', 5, 17);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('candle', 'Mantel candle', 'A candle on the mantel, glowing for a world without hunger.', 20, 'floor', 10230, 'fireplace', 'welthungerhilfe', 5, 18);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('desk-lamp', 'Study lamp', 'A bright lamp for late-night studying.', 35, 'floor', 10702, 'table', 'save-the-children', 10, 19);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('stocking-red', 'Red stocking', 'A red stocking on the mantel, ready for small surprises.', 25, 'floor', 10250, 'fireplace', 'drk', 10, 20);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('stocking-green', 'Green stocking', 'A green stocking with a treat for every furry friend.', 25, 'floor', 10260, 'fireplace', 'tierschutzbund', 10, 21);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('wreath', 'Winter wreath', 'An evergreen wreath with a red bow, for a full year of care for animals.', 40, 'floor', 10210, 'fireplace', 'vier-pfoten', 12, 22);
--> statement-breakpoint
INSERT INTO `item` (`id`, `name`, `description`, `price`, `kind`, `z`, `parent_id`, `ngo_id`, `required_months`, `sort`) VALUES ('mantel-frame', 'Family photo', 'A framed photo on the mantel – every child belongs in a family.', 35, 'floor', 10240, 'fireplace', 'sos-kinderdoerfer', 12, 23);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('fireplace', 1, '/cabin/items/fireplace/1.gif', 254, 722, 434, 538, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('fireplace', 2, '/cabin/items/fireplace/2.gif', 237, 448, 446, 844, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('fireplace', 3, '/cabin/items/fireplace/3.gif', 221, 455, 478, 834, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('bookshelf', 1, '/cabin/items/bookshelf/1.webp', 702, 503, 300, 476, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('bookshelf', 2, '/cabin/items/bookshelf/2.webp', 673, 298, 348, 692, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('bookshelf', 3, '/cabin/items/bookshelf/3.webp', 625, 259, 434, 778, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('bed', 1, '/cabin/items/bed/1.webp', 947, 812, 592, 568, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('bed', 2, '/cabin/items/bed/2.webp', 903, 805, 660, 577, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('bed', 3, '/cabin/items/bed/3.webp', 902, 740, 656, 614, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('table', 1, '/cabin/items/table/1.webp', 521, 1232, 376, 372, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('table', 2, '/cabin/items/table/2.webp', 498, 1176, 450, 475, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('table', 3, '/cabin/items/table/3.webp', 468, 1162, 490, 506, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('chair', 1, '/cabin/items/chair/1.webp', 769, 1274, 140, 176, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('chair', 2, '/cabin/items/chair/2.webp', 755, 1103, 224, 372, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('chair', 3, '/cabin/items/chair/3.webp', 711, 1052, 276, 430, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('nightstand', 1, '/cabin/items/nightstand/1.webp', 1540, 1098, 168, 200, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('nightstand', 2, '/cabin/items/nightstand/2.webp', 1522, 1102, 192, 220, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('rug', 1, '/cabin/items/rug/1.webp', 538, 1036, 814, 498, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('rug', 2, '/cabin/items/rug/2.webp', 365, 919, 1262, 724, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('potted-plant', 1, '/cabin/items/potted-plant/1.webp', 813, 1438, 212, 282, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('potted-plant', 2, '/cabin/items/potted-plant/2.webp', 797, 1377, 234, 364, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('record-player', 1, '/cabin/items/record-player/1.webp', 113, 1123, 240, 219, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('book', 1, '/cabin/items/book/1.webp', 645, 1299, 120, 84, '{"1":[0,0],"2":[11,-20],"3":[1,-19]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('book', 2, '/cabin/items/book/2.webp', 620, 1231, 180, 116, '{"1":[-11,23],"2":[0,0],"3":[-11,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('book', 3, '/cabin/items/book/3.webp', 645, 1219, 158, 102, '{"1":[-7,29],"2":[9,3],"3":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('hanging-plant-right', 1, '/cabin/items/hanging-plant-right/1.webp', 1112, 332, 168, 331, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('hanging-plant-right', 2, '/cabin/items/hanging-plant-right/2.webp', 1102, 342, 156, 308, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('frame-botanical', 1, '/cabin/items/frame-botanical/1.webp', 1568, 606, 110, 188, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('frame-botanical', 2, '/cabin/items/frame-botanical/2.webp', 1522, 630, 206, 316, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('frame-landscape', 1, '/cabin/items/frame-landscape/1.webp', 1320, 480, 152, 225, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('frame-landscape', 2, '/cabin/items/frame-landscape/2.webp', 1266, 399, 256, 325, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('mug', 1, '/cabin/items/mug/1.webp', 753, 1312, 78, 81, '{"1":[-22,11],"2":[0,0],"3":[-2,2]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('bedside-lamp', 1, '/cabin/items/bedside-lamp/1.webp', 1576, 1003, 116, 152, '{"1":[4,-7],"2":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('hanging-plant-left', 1, '/cabin/items/hanging-plant-left/1.webp', 126, 580, 130, 256, NULL);
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('pen-cup', 1, '/cabin/items/pen-cup/1.webp', 786, 1282, 52, 96, '{"1":[-26,13],"2":[1,0],"3":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('garland', 1, '/cabin/items/garland/1.webp', 267, 734, 456, 260, '{"1":[1,0],"2":[16,23],"3":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('candle', 1, '/cabin/items/candle/1.webp', 326, 831, 76, 110, '{"1":[-4,-24],"2":[0,0],"3":[-27,-35]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('desk-lamp', 1, '/cabin/items/desk-lamp/1.webp', 518, 1118, 122, 164, '{"1":[26,42],"2":[22,2],"3":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('stocking-red', 1, '/cabin/items/stocking-red/1.webp', 457, 840, 74, 130, '{"1":[1,3],"2":[15,25],"3":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('stocking-green', 1, '/cabin/items/stocking-green/1.webp', 617, 762, 72, 128, '{"1":[-20,15],"2":[-1,27],"3":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('wreath', 1, '/cabin/items/wreath/1.webp', 408, 603, 140, 162, '{"1":[4,31],"2":[11,43],"3":[0,0]}');
--> statement-breakpoint
INSERT INTO `item_sprite` (`item_id`, `level`, `url`, `x`, `y`, `w`, `h`, `offsets`) VALUES ('mantel-frame', 1, '/cabin/items/mantel-frame/1.webp', 540, 700, 104, 121, '{"1":[-13,-9],"2":[0,0],"3":[-2,-38]}');
