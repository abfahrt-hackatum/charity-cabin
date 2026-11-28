CREATE TABLE native_auth_rate_limit (
	key text PRIMARY KEY NOT NULL,
	window integer NOT NULL,
	attempts integer NOT NULL
);
CREATE INDEX native_auth_rate_limit_window ON native_auth_rate_limit (window);
