-- Signup bonus: welcome gift (= first monthly amount) granted once when giving starts.
-- Existing donors keep 0 (they already have glimmers).
ALTER TABLE `user` ADD `signup_bonus` integer DEFAULT 0 NOT NULL;
