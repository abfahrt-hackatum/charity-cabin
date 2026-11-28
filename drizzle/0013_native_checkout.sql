CREATE TABLE native_checkout (
	user_id text PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	attempt text NOT NULL,
	fingerprint text NOT NULL,
	expires_at integer NOT NULL,
	stripe_id text
);
