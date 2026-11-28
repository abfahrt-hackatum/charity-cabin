-- Puts the pitch's "maxed out" account (maxed@charitycabin.app) into its state, relative to "now".
-- Shown on the pitch's first and last slide. Run with `npm run demo:reset` (local) or
-- `npm run demo:reset:remote`; the deck also runs it whenever its phone switches to this account.
--
-- €150 a month to WWF / MSF / UNICEF / Tafel, day 10 of month 14 (13 donations made):
--  * every active item in the room, each at its highest level (all NGO exclusives included);
--  * the WWF vinyl spins on the record player;
--  * nothing to upgrade, the shop is empty, all news read.
-- Earned = 13 × 150 + 150 × 10/30 + 150 welcome gift = 2150; collected 2100.

INSERT OR IGNORE INTO user (id, email, name, password_hash, role) VALUES
	('pitch-maxed', 'maxed@charitycabin.app', 'Robin', 'pbkdf2$100000$NQQfZZDFMEEyxRfPaGmGsQ==$D/9e4mqdAYwauhELNOnTFgWPy+MbHqDzhM6U+EzV/4Y=', 'donor');

DELETE FROM allocation WHERE user_id = 'pitch-maxed';
INSERT INTO allocation (user_id, ngo_id, percent) VALUES
	('pitch-maxed', 'wwf', 40),
	('pitch-maxed', 'msf', 30),
	('pitch-maxed', 'unicef', 20),
	('pitch-maxed', 'tafel', 10);

-- donation rows are rebuilt from the clock on the next request (syncDonations)
DELETE FROM donation WHERE user_id = 'pitch-maxed';

-- every item at its top level; price_paid = price + upgrades (1.5× for level 2, 2.5× for level 3)
DELETE FROM owned_item WHERE user_id = 'pitch-maxed';
INSERT INTO owned_item (user_id, item_id, price_paid, placed, level, level_since, created_at)
SELECT
	'pitch-maxed',
	i.id,
	i.price
		+ CASE WHEN MAX(s.level) >= 2 THEN ROUND(i.price * 1.5) ELSE 0 END
		+ CASE WHEN MAX(s.level) >= 3 THEN ROUND(i.price * 2.5) ELSE 0 END,
	1,
	MAX(s.level),
	(unixepoch() - 30 * 86400) * 1000,
	(unixepoch() - 300 * 86400) * 1000
FROM item i JOIN item_sprite s ON s.item_id = i.id
WHERE i.active = 1
GROUP BY i.id;

DELETE FROM owned_vinyl WHERE user_id = 'pitch-maxed';
INSERT INTO owned_vinyl (user_id, vinyl_id, price_paid)
SELECT 'pitch-maxed', id, price FROM vinyl WHERE ngo_id = 'wwf';

UPDATE user SET
	monthly_amount = 150,
	signup_bonus = 150,
	subscription_start = (unixepoch() - 400 * 86400) * 1000,
	time_offset_days = 0,
	tokens_collected = 2100,
	stripe_customer_id = NULL,
	stripe_subscription_id = NULL,
	vinyl_id = (SELECT id FROM vinyl WHERE ngo_id = 'wwf'),
	news_seen_at = unixepoch() * 1000
WHERE id = 'pitch-maxed';
