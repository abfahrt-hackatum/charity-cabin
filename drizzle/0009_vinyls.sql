-- NGO-branded vinyls for the record player: bought in the vinyl store (separate from the shop),
-- collected per donor, and one of them can lie on the record player (`user.vinyl_id`).
CREATE TABLE `vinyl` (
	`id` text PRIMARY KEY NOT NULL,
	`ngo_id` text NOT NULL REFERENCES `ngo`(`id`) ON DELETE cascade,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`price` integer NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);--> statement-breakpoint
CREATE INDEX `vinyl_ngo_idx` ON `vinyl` (`ngo_id`);--> statement-breakpoint
CREATE TABLE `owned_vinyl` (
	`user_id` text NOT NULL REFERENCES `user`(`id`) ON DELETE cascade,
	`vinyl_id` text NOT NULL REFERENCES `vinyl`(`id`) ON DELETE cascade,
	`price_paid` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	PRIMARY KEY(`user_id`, `vinyl_id`)
);--> statement-breakpoint
ALTER TABLE `user` ADD `vinyl_id` text REFERENCES `vinyl`(`id`) ON DELETE set null;--> statement-breakpoint
-- one vinyl per NGO, branded with its logo and accent colour
INSERT INTO vinyl (id, ngo_id, title, description, price, sort)
SELECT
	'vinyl-' || id,
	id,
	CASE id
		WHEN 'wwf' THEN 'Songs of the Wild'
		WHEN 'nabu' THEN 'Birdsong at Dawn'
		WHEN 'greenpeace' THEN 'Green Waves'
		WHEN 'tierschutzbund' THEN 'Purrs & Paws'
		WHEN 'vier-pfoten' THEN 'Four Paw Shuffle'
		WHEN 'msf' THEN 'Night Shift Lullabies'
		WHEN 'drk' THEN 'Helping Hands'
		WHEN 'dkms' THEN 'Match Made'
		WHEN 'welthungerhilfe' THEN 'Harvest Moon'
		WHEN 'tafel' THEN 'Kitchen Table Tunes'
		WHEN 'unicef' THEN 'Playground Melodies'
		WHEN 'save-the-children' THEN 'Little Voices'
		WHEN 'sos-kinderdoerfer' THEN 'Home Sweet Home'
		WHEN 'imc-weekendschool' THEN 'Weekend Wonders'
		WHEN 'codam' THEN 'Lo-fi Code Beats'
		WHEN 'the-bridge' THEN 'Bridges & Ballads'
		WHEN 'bon-timoun' THEN 'Sunny Schoolyard'
		WHEN 'ocean-cleanup' THEN 'Tides & Tidepools'
		WHEN 'prisma' THEN 'All Colours'
		WHEN 'aktion-mensch' THEN 'Together'
		WHEN 'amnesty' THEN 'Candlelight'
		ELSE short_name || ' Sessions'
	END,
	'A cozy record from ' || short_name || ' for Mochi’s record player.',
	15,
	sort
FROM ngo;
