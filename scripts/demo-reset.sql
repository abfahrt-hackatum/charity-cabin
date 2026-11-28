-- Puts demo@charitycabin.app into a pitch-ready state, relative to "now".
-- Run right before a demo: `npm run demo:reset` (local) or `npm run demo:reset:remote`.
--
-- €150 a month to WWF / MSF / UNICEF / Tafel, day 25 of month 4 (4 donations made):
--  * the next "+1 month" in the room unlocks the 5-month exclusives (WWF, MSF, UNICEF);
--    (WWF jungle hanging plant, MSF bedside lamp on the nightstand, UNICEF pencil cup on the desk);
--  * a furnished room with some upgraded items and one upgrade ready: the fireplace
--    (level 2 to 3 for 113 glimmers, big and in the middle, so the badge is easy to see);
--  * the shop still offers the floor plant and the hanging plant;
--  * 58 glimmers to collect, 153 in the wallet; the last 2 news posts are unread.
-- Earned = 3 × 150 + 150 × 25/30 + 150 welcome gift = 725; spent 514; collected 667.

UPDATE user SET
	monthly_amount = 150,
	signup_bonus = 150,
	subscription_start = (unixepoch() - 114 * 86400) * 1000,
	time_offset_days = 0,
	tokens_collected = 667,
	stripe_customer_id = NULL,
	stripe_subscription_id = NULL,
	vinyl_id = NULL,
	news_seen_at = (
		SELECT created_at - 1 FROM news_post
		WHERE ngo_id IN ('wwf', 'msf', 'unicef', 'tafel')
		ORDER BY created_at DESC LIMIT 1 OFFSET 1
	)
WHERE id = 'demo-donor';

-- no vinyls yet: the pitch buys one live in the vinyl store (15 glimmers each)
DELETE FROM owned_vinyl WHERE user_id = 'demo-donor';

DELETE FROM allocation WHERE user_id = 'demo-donor';
INSERT INTO allocation (user_id, ngo_id, percent) VALUES
	('demo-donor', 'wwf', 40),
	('demo-donor', 'msf', 30),
	('demo-donor', 'unicef', 20),
	('demo-donor', 'tafel', 10);

-- donation rows are rebuilt from the clock on the next request (syncDonations)
DELETE FROM donation WHERE user_id = 'demo-donor';

-- price_paid = price + upgrades (1.5× for level 2, 2.5× for level 3, rounded)
DELETE FROM owned_item WHERE user_id = 'demo-donor';
INSERT INTO owned_item (user_id, item_id, price_paid, placed, level, level_since, created_at) VALUES
	('demo-donor', 'fireplace', 113, 1, 2, (unixepoch() - 10 * 86400) * 1000, (unixepoch() - 105 * 86400) * 1000),
	('demo-donor', 'bed', 113, 1, 2, (unixepoch() - 2 * 86400) * 1000, (unixepoch() - 100 * 86400) * 1000),
	('demo-donor', 'bookshelf', 75, 1, 2, (unixepoch() - 2 * 86400) * 1000, (unixepoch() - 80 * 86400) * 1000),
	('demo-donor', 'table', 63, 1, 2, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 70 * 86400) * 1000),
	('demo-donor', 'chair', 20, 1, 1, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 1 * 86400) * 1000),
	('demo-donor', 'rug', 50, 1, 2, (unixepoch() - 3 * 86400) * 1000, (unixepoch() - 60 * 86400) * 1000),
	('demo-donor', 'nightstand', 18, 1, 1, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 1 * 86400) * 1000),
	('demo-donor', 'record-player', 30, 1, 1, (unixepoch() - 2 * 86400) * 1000, (unixepoch() - 2 * 86400) * 1000),
	('demo-donor', 'book', 20, 1, 2, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 40 * 86400) * 1000),
	('demo-donor', 'mug', 12, 1, 1, (unixepoch() - 5 * 86400) * 1000, (unixepoch() - 5 * 86400) * 1000);
