-- The pencil cup stood on top of the cocoa mug: it now has its own spot behind the mug, towards
-- the back right of the desk, at every desk level (art/catalog.json "overrides"), and is drawn
-- behind the mug.
UPDATE `item` SET `z` = 10715 WHERE `id` = 'pen-cup';
UPDATE `item_sprite` SET `offsets` = '{"1":[24,-14],"2":[50,-27],"3":[50,-27]}' WHERE `item_id` = 'pen-cup' AND `level` = 1;
