-- Iteration 2: items get their own spot (bounding box) and an explicit layer order (z) instead of
-- shared slots. Hand-written (no table rebuild) so owned_item rows are kept.
ALTER TABLE `item` ADD `kind` text DEFAULT 'floor' NOT NULL;--> statement-breakpoint
ALTER TABLE `item` ADD `z` integer DEFAULT 10000 NOT NULL;--> statement-breakpoint
ALTER TABLE `item` ADD `box_x` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `item` ADD `box_y` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `item` ADD `box_w` integer DEFAULT 2000 NOT NULL;--> statement-breakpoint
ALTER TABLE `item` ADD `box_h` integer DEFAULT 2000 NOT NULL;--> statement-breakpoint
ALTER TABLE `item` ADD `parent_id` text;--> statement-breakpoint
ALTER TABLE `item` DROP COLUMN `slot`;--> statement-breakpoint
-- Spots of the demo art (generated with scripts/measure-art.mjs)
UPDATE item SET kind = 'wall', z = 835, box_x = 690, box_y = 668, box_w = 200, box_h = 167, parent_id = NULL, layer_url = '/cabin/items/book-shelf.svg' WHERE id = 'book-shelf';--> statement-breakpoint
UPDATE item SET kind = 'wall', z = 975, box_x = 430, box_y = 807, box_w = 140, box_h = 168, parent_id = NULL, layer_url = '/cabin/items/first-aid-cabinet.svg' WHERE id = 'first-aid-cabinet';--> statement-breakpoint
UPDATE item SET kind = 'wall', z = 982, box_x = 230, box_y = 775, box_w = 150, box_h = 207, parent_id = NULL, layer_url = '/cabin/items/family-photos.svg' WHERE id = 'family-photos';--> statement-breakpoint
UPDATE item SET kind = 'wall', z = 527, box_x = 1056, box_y = 447, box_w = 68, box_h = 80, parent_id = NULL, layer_url = '/cabin/items/wall-clock.svg' WHERE id = 'wall-clock';--> statement-breakpoint
UPDATE item SET kind = 'wall', z = 703, box_x = 1140, box_y = 488, box_w = 120, box_h = 215, parent_id = NULL, layer_url = '/cabin/items/ocean-poster.svg' WHERE id = 'ocean-poster';--> statement-breakpoint
UPDATE item SET kind = 'wall', z = 790, box_x = 1290, box_y = 575, box_w = 120, box_h = 215, parent_id = NULL, layer_url = '/cabin/items/sunset-print.svg' WHERE id = 'sunset-print';--> statement-breakpoint
UPDATE item SET kind = 'wall', z = 899, box_x = 1490, box_y = 690, box_w = 110, box_h = 209, parent_id = NULL, layer_url = '/cabin/items/moon-poster.svg' WHERE id = 'moon-poster';--> statement-breakpoint
UPDATE item SET kind = 'wall', z = 941, box_x = 1689, box_y = 831, box_w = 82, box_h = 110, parent_id = NULL, layer_url = '/cabin/items/bird-house.svg' WHERE id = 'bird-house';--> statement-breakpoint
UPDATE item SET kind = 'rug', z = 6271, box_x = 872, box_y = 1123, box_w = 256, box_h = 148, parent_id = NULL, layer_url = '/cabin/items/terracotta-rug.svg' WHERE id = 'terracotta-rug';--> statement-breakpoint
UPDATE item SET kind = 'rug', z = 6334, box_x = 1204, box_y = 1199, box_w = 232, box_h = 135, parent_id = NULL, layer_url = '/cabin/items/round-rug.svg' WHERE id = 'round-rug';--> statement-breakpoint
UPDATE item SET kind = 'rug', z = 6340, box_x = 552, box_y = 1192, box_w = 256, box_h = 148, parent_id = NULL, layer_url = '/cabin/items/alphabet-rug.svg' WHERE id = 'alphabet-rug';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 10798, box_x = 966, box_y = 511, box_w = 68, box_h = 287, parent_id = NULL, layer_url = '/cabin/items/floor-lamp.svg' WHERE id = 'floor-lamp';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11224, box_x = 1661, box_y = 1084, box_w = 70, box_h = 140, parent_id = NULL, layer_url = '/cabin/items/warm-lantern.svg' WHERE id = 'warm-lantern';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 10919, box_x = 825, box_y = 711, box_w = 174, box_h = 208, parent_id = NULL, layer_url = '/cabin/items/side-table.svg' WHERE id = 'side-table';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 10920, box_x = 857, box_y = 756, box_w = 106, box_h = 83, parent_id = 'side-table', layer_url = '/cabin/items/record-player.svg' WHERE id = 'record-player';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11012, box_x = 665, box_y = 837, box_w = 174, box_h = 175, parent_id = NULL, layer_url = '/cabin/items/kids-desk.svg' WHERE id = 'kids-desk';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11029, box_x = 932, box_y = 943, box_w = 80, box_h = 86, parent_id = NULL, layer_url = '/cabin/items/harvest-basket.svg' WHERE id = 'harvest-basket';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11544, box_x = 880, box_y = 1458, box_w = 80, box_h = 86, parent_id = NULL, layer_url = '/cabin/items/bread-basket.svg' WHERE id = 'bread-basket';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11062, box_x = 1093, box_y = 742, box_w = 322, box_h = 320, parent_id = NULL, layer_url = '/cabin/items/cozy-bed.svg' WHERE id = 'cozy-bed';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11189, box_x = 1313, box_y = 870, box_w = 322, box_h = 319, parent_id = NULL, layer_url = '/cabin/items/rescue-blanket-bed.svg' WHERE id = 'rescue-blanket-bed';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11133, box_x = 513, box_y = 886, box_w = 214, box_h = 247, parent_id = NULL, layer_url = '/cabin/items/armchair.svg' WHERE id = 'armchair';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11261, box_x = 293, box_y = 1013, box_w = 214, box_h = 248, parent_id = NULL, layer_url = '/cabin/items/sleeping-cat.svg' WHERE id = 'sleeping-cat';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11341, box_x = 524, box_y = 1233, box_w = 192, box_h = 108, parent_id = NULL, layer_url = '/cabin/items/bean-bag.svg' WHERE id = 'bean-bag';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11450, box_x = 714, box_y = 1270, box_w = 132, box_h = 180, parent_id = NULL, layer_url = '/cabin/items/panda-beanbag.svg' WHERE id = 'panda-beanbag';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11299, box_x = 1258, box_y = 1120, box_w = 124, box_h = 179, parent_id = NULL, layer_url = '/cabin/items/bear-plush.svg' WHERE id = 'bear-plush';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11336, box_x = 1419, box_y = 1092, box_w = 122, box_h = 244, parent_id = NULL, layer_url = '/cabin/items/potted-monstera.svg' WHERE id = 'potted-monstera';--> statement-breakpoint
UPDATE item SET kind = 'floor', z = 11483, box_x = 1185, box_y = 1350, box_w = 94, box_h = 133, parent_id = NULL, layer_url = '/cabin/items/cactus-trio.svg' WHERE id = 'cactus-trio';--> statement-breakpoint
-- NGO uploads made before this migration were drawn for the old 1000px canvas; they keep a full-canvas box.
UPDATE item SET kind = 'floor', z = 10000 WHERE layer_url LIKE '/media/%';
