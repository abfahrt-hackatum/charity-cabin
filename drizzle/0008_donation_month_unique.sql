-- One simulated donation row per donor, NGO and month. Without it, two requests syncing the
-- virtual clock at the same time (e.g. right after `demo:reset`) both inserted the same months
-- and doubled the donor's glimmers. Rows from Stripe invoices are unique per invoice already.
DELETE FROM `donation`
WHERE `stripe_invoice_id` IS NULL
	AND `id` NOT IN (
		SELECT min(`id`) FROM `donation`
		WHERE `stripe_invoice_id` IS NULL
		GROUP BY `user_id`, `ngo_id`, `month_index`
	);--> statement-breakpoint
CREATE UNIQUE INDEX `donation_simulated_month_idx` ON `donation` (`user_id`,`ngo_id`,`month_index`) WHERE `stripe_invoice_id` IS NULL;
