-- Stripe payments: customer/subscription per donor, and the invoice that paid a donation
-- (one row per NGO per invoice, so webhook retries never count twice).
ALTER TABLE `user` ADD `stripe_customer_id` text;--> statement-breakpoint
ALTER TABLE `user` ADD `stripe_subscription_id` text;--> statement-breakpoint
ALTER TABLE `donation` ADD `stripe_invoice_id` text;--> statement-breakpoint
CREATE UNIQUE INDEX `donation_invoice_ngo_idx` ON `donation` (`stripe_invoice_id`,`ngo_id`);
