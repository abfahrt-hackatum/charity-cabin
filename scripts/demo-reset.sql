-- Puts demo@charitycabin.app into a pitch-ready state, relative to "now".
-- Run right before a demo: `npm run demo:reset` (local) or `npm run demo:reset:remote`.
--
-- €150 a month to WWF / MSF / UNICEF / Tafel, day 25 of month 4 (4 donations made):
--  * the next "+1 month" in the room unlocks the 5-month exclusives (WWF, MSF, UNICEF);
--  * a furnished room with some upgraded items and one upgrade ready (floor lamp);
--  * 18 glimmers to collect, 40 in the wallet; the last 2 news posts are unread.
-- Earned = 3 × 150 + 150 × 25/30 + 150 welcome gift = 725; spent 667; collected 707.

UPDATE user SET
	monthly_amount = 150,
	signup_bonus = 150,
	subscription_start = (unixepoch() - 114 * 86400) * 1000,
	time_offset_days = 0,
	tokens_collected = 707,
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
	('demo-donor', 'armchair', 150, 1, 3, (unixepoch() - 20 * 86400) * 1000, (unixepoch() - 100 * 86400) * 1000),
	('demo-donor', 'cozy-bed', 226, 1, 3, (unixepoch() - 15 * 86400) * 1000, (unixepoch() - 90 * 86400) * 1000),
	('demo-donor', 'book-shelf', 45, 1, 2, (unixepoch() - 2 * 86400) * 1000, (unixepoch() - 60 * 86400) * 1000),
	('demo-donor', 'potted-monstera', 76, 1, 3, (unixepoch() - 30 * 86400) * 1000, (unixepoch() - 80 * 86400) * 1000),
	('demo-donor', 'floor-lamp', 20, 1, 1, (unixepoch() - 10 * 86400) * 1000, (unixepoch() - 10 * 86400) * 1000),
	('demo-donor', 'terracotta-rug', 15, 1, 1, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 110 * 86400) * 1000),
	('demo-donor', 'side-table', 18, 1, 1, (unixepoch() - 2 * 86400) * 1000, (unixepoch() - 50 * 86400) * 1000),
	('demo-donor', 'record-player', 30, 1, 1, (unixepoch() - 2 * 86400) * 1000, (unixepoch() - 2 * 86400) * 1000),
	('demo-donor', 'sunset-print', 12, 1, 1, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 40 * 86400) * 1000),
	('demo-donor', 'wall-clock', 10, 1, 1, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 70 * 86400) * 1000),
	('demo-donor', 'bread-basket', 20, 1, 1, (unixepoch() - 2 * 86400) * 1000, (unixepoch() - 20 * 86400) * 1000),
	('demo-donor', 'round-rug', 20, 1, 1, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 30 * 86400) * 1000),
	('demo-donor', 'bean-bag', 25, 1, 1, (unixepoch() - 1 * 86400) * 1000, (unixepoch() - 45 * 86400) * 1000);
