import { sql } from 'drizzle-orm';
import {
	index,
	integer,
	primaryKey,
	sqliteTable,
	text,
	uniqueIndex
} from 'drizzle-orm/sqlite-core';

const id = () =>
	text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
	integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.default(sql`(unixepoch() * 1000)`);

export const category = sqliteTable('category', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	description: text('description').notNull(),
	icon: text('icon').notNull(),
	sort: integer('sort').notNull().default(0)
});

export const ngo = sqliteTable('ngo', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	shortName: text('short_name').notNull(),
	categoryId: text('category_id')
		.notNull()
		.references(() => category.id),
	tagline: text('tagline').notNull(),
	description: text('description').notNull(),
	website: text('website').notNull(),
	color: text('color').notNull(),
	/** Logo (square icon) served from static/ngos/, shown in onboarding. */
	logoUrl: text('logo_url'),
	sort: integer('sort').notNull().default(0),
	/** Impact unit: one unit (e.g. "kg of trash removed") costs this many cents. Null = no unit. */
	impactCents: integer('impact_cents'),
	impactUnitOne: text('impact_unit_one'),
	impactUnit: text('impact_unit'),
	/** Where the NGO publishes this figure (shown as "Source" next to the estimate). */
	impactSource: text('impact_source')
});

export const user = sqliteTable('user', {
	id: id(),
	email: text('email').notNull().unique(),
	name: text('name').notNull(),
	passwordHash: text('password_hash').notNull(),
	role: text('role', { enum: ['donor', 'ngo'] })
		.notNull()
		.default('donor'),
	/** For role 'ngo': the NGO this account manages. */
	ngoId: text('ngo_id').references(() => ngo.id),
	monthlyAmount: integer('monthly_amount').notNull().default(0), // whole euros
	subscriptionStart: integer('subscription_start', { mode: 'timestamp_ms' }),
	/** Demo clock: days added to "now" for this user. */
	timeOffsetDays: integer('time_offset_days').notNull().default(0),
	/** Tokens moved from "accrued" into the wallet via the daily collect button. */
	tokensCollected: integer('tokens_collected').notNull().default(0),
	/** Welcome gift in tokens (= first monthly amount), granted once when giving starts. */
	signupBonus: integer('signup_bonus').notNull().default(0),
	/** When the donor last opened the impact page (news posted since then is marked new). */
	newsSeenAt: integer('news_seen_at', { mode: 'timestamp_ms' }),
	/** Stripe customer / subscription (null when payments are mocked or skipped). */
	stripeCustomerId: text('stripe_customer_id'),
	stripeSubscriptionId: text('stripe_subscription_id'),
	/** Vinyl lying on the record player (one the donor owns), or null. */
	vinylId: text('vinyl_id'),
	createdAt: createdAt()
});

export const session = sqliteTable('session', {
	id: text('id').primaryKey(), // sha-256 of the cookie token
	userId: text('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull()
});

export const nativeAuthRateLimit = sqliteTable(
	'native_auth_rate_limit',
	{
		key: text('key').primaryKey().notNull(),
		window: integer('window').notNull(),
		attempts: integer('attempts').notNull()
	},
	(t) => [index('native_auth_rate_limit_window').on(t.window)]
);

export const nativeCheckout = sqliteTable('native_checkout', {
	userId: text('user_id')
		.primaryKey()
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	attempt: text('attempt').notNull(),
	fingerprint: text('fingerprint').notNull(),
	expiresAt: integer('expires_at').notNull(),
	stripeId: text('stripe_id')
});

export const allocation = sqliteTable(
	'allocation',
	{
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		ngoId: text('ngo_id')
			.notNull()
			.references(() => ngo.id),
		/** Exact share in percent (12.5, 33.333…). SQLite keeps fractions as REAL in this column. */
		percent: integer('percent').notNull()
	},
	(t) => [primaryKey({ columns: [t.userId, t.ngoId] })]
);

export const donation = sqliteTable(
	'donation',
	{
		id: id(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		ngoId: text('ngo_id')
			.notNull()
			.references(() => ngo.id),
		/** 1-based month of the subscription this donation belongs to. */
		monthIndex: integer('month_index').notNull(),
		amountCents: integer('amount_cents').notNull(),
		/** Stripe invoice that paid this donation (null for mocked/skipped donations). */
		stripeInvoiceId: text('stripe_invoice_id'),
		createdAt: createdAt()
	},
	(t) => [
		index('donation_user_idx').on(t.userId),
		index('donation_ngo_idx').on(t.ngoId),
		// one row per NGO per invoice: makes webhook retries harmless
		uniqueIndex('donation_invoice_ngo_idx').on(t.stripeInvoiceId, t.ngoId),
		// one simulated row per NGO per month: two requests syncing at once can't double it
		uniqueIndex('donation_simulated_month_idx')
			.on(t.userId, t.ngoId, t.monthIndex)
			.where(sql`${t.stripeInvoiceId} is null`)
	]
);

export const item = sqliteTable('item', {
	id: id(),
	name: text('name').notNull(),
	description: text('description').notNull(),
	price: integer('price').notNull(),
	/** 'wall' hangs on a wall, 'rug' lies flat on the floor, 'floor' stands on the floor. */
	kind: text('kind', { enum: ['wall', 'rug', 'floor'] })
		.notNull()
		.default('floor'),
	/** Layer order in the room: higher is drawn in front. */
	z: integer('z').notNull().default(10000),
	/** Item this one rests on (e.g. a candle on the fireplace); offered only once the parent is owned. */
	parentId: text('parent_id'),
	/** Optimistic guard for NGO artwork and metadata edits. */
	editRevision: text('edit_revision'),
	/** Optional dedicated shop thumbnail; otherwise the level-1 sprite is shown. */
	thumbUrl: text('thumb_url'),
	/** Set for NGO-exclusive loyalty items. */
	ngoId: text('ngo_id').references(() => ngo.id),
	requiredMonths: integer('required_months'),
	active: integer('active', { mode: 'boolean' }).notNull().default(true),
	sort: integer('sort').notNull().default(0),
	createdAt: createdAt()
});

/**
 * Art of an item per level: a sprite drawn at its own placement on the room canvas (see
 * static/cabin/README.md). An item without a level-2 sprite has no upgrades.
 */
export const itemSprite = sqliteTable(
	'item_sprite',
	{
		itemId: text('item_id')
			.notNull()
			.references(() => item.id, { onDelete: 'cascade' }),
		level: integer('level').notNull(),
		url: text('url').notNull(),
		/** Where the sprite is drawn (canvas px, top-left) and its size. */
		x: integer('x').notNull(),
		y: integer('y').notNull(),
		w: integer('w').notNull(),
		h: integer('h').notNull(),
		/**
		 * Items on a parent: JSON `{ "<parent level>": [dx, dy] }`, the shift that keeps the sprite on
		 * the parent's surface at that level (the parent's art differs per level).
		 */
		offsets: text('offsets', { mode: 'json' }).$type<Record<string, [number, number]>>()
	},
	(t) => [primaryKey({ columns: [t.itemId, t.level] })]
);

export const ownedItem = sqliteTable(
	'owned_item',
	{
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		itemId: text('item_id')
			.notNull()
			.references(() => item.id, { onDelete: 'cascade' }),
		/** Total glimmers spent on this item: purchase plus upgrades. */
		pricePaid: integer('price_paid').notNull(),
		/** Upgrade level 1–3. */
		level: integer('level').notNull().default(1),
		/** When the current level was reached (user's virtual clock); starts the build period. */
		levelSince: integer('level_since', { mode: 'timestamp_ms' }),
		placed: integer('placed', { mode: 'boolean' }).notNull().default(true),
		createdAt: createdAt()
	},
	(t) => [primaryKey({ columns: [t.userId, t.itemId] })]
);

/** NGO-branded record for the record player, sold in the vinyl store (not in the shop). */
export const vinyl = sqliteTable(
	'vinyl',
	{
		id: id(),
		ngoId: text('ngo_id')
			.notNull()
			.references(() => ngo.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		description: text('description').notNull(),
		price: integer('price').notNull(),
		active: integer('active', { mode: 'boolean' }).notNull().default(true),
		sort: integer('sort').notNull().default(0),
		createdAt: createdAt()
	},
	(t) => [index('vinyl_ngo_idx').on(t.ngoId)]
);

export const ownedVinyl = sqliteTable(
	'owned_vinyl',
	{
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		vinylId: text('vinyl_id')
			.notNull()
			.references(() => vinyl.id, { onDelete: 'cascade' }),
		pricePaid: integer('price_paid').notNull(),
		createdAt: createdAt()
	},
	(t) => [primaryKey({ columns: [t.userId, t.vinylId] })]
);

export const newsPost = sqliteTable(
	'news_post',
	{
		id: id(),
		ngoId: text('ngo_id')
			.notNull()
			.references(() => ngo.id, { onDelete: 'cascade' }),
		authorId: text('author_id').references(() => user.id, { onDelete: 'set null' }),
		title: text('title').notNull(),
		body: text('body').notNull(),
		imageUrl: text('image_url'),
		createdAt: createdAt(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
	},
	(t) => [index('news_ngo_idx').on(t.ngoId)]
);

export type User = typeof user.$inferSelect;
export type Session = typeof session.$inferSelect;
export type Ngo = typeof ngo.$inferSelect;
export type Category = typeof category.$inferSelect;
export type Item = typeof item.$inferSelect;
export type ItemSprite = typeof itemSprite.$inferSelect;
export type NewsPost = typeof newsPost.$inferSelect;
export type Vinyl = typeof vinyl.$inferSelect;

export function publicItem(item: Item): Omit<Item, 'editRevision'> {
	const { editRevision, ...fields } = item;
	void editRevision;
	return fields;
}
