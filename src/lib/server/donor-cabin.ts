import { error } from '@sveltejs/kit';
import { and, eq, sql } from 'drizzle-orm';
import { RECORD_PLAYER_ID } from '#lib/cabin/canvas.js';
import { glimmers, pickOffers, virtualNow } from '#lib/domain.js';
import {
	getCatalog,
	getRoomLayers,
	getVinylShelf,
	getWallet,
	unreadNewsCount,
	walletForSpending
} from './account';
import { db, schema } from './db';
import type { User } from './db/schema';

export async function getRoom(user: User) {
	const [layers, unreadNews, unlocked] = await Promise.all([
		getRoomLayers(user),
		unreadNewsCount(user),
		unlockedRewards(user)
	]);
	return { layers, unreadNews, unlockedRewards: unlocked };
}

/** NGO exclusives the donor has unlocked but not bought yet (badge on the room's Shop button). */
export async function unlockedRewards(user: User) {
	const catalog = await getCatalog(user);
	return catalog.filter((i) => i.available && i.loyalty?.unlocked && i.loyalty.supporting).length;
}

export async function getShop(user: User) {
	const [catalog, wallet] = await Promise.all([getCatalog(user), getWallet(user)]);
	const rewards = catalog
		.filter((i) => i.loyalty)
		.map((i) => ({
			id: i.id,
			name: i.name,
			url: i.art.url,
			thumbUrl: i.thumbUrl,
			owned: i.owned,
			loyalty: i.loyalty!
		}))
		.sort(
			(a, b) =>
				Number(a.owned) - Number(b.owned) ||
				a.loyalty.remaining - b.loyalty.remaining ||
				a.name.localeCompare(b.name)
		);
	return { offers: pickOffers(catalog, user.id, undefined, wallet.spendable), rewards, wallet };
}

export async function getShopItem(user: User, id: string) {
	const [catalog, layers] = await Promise.all([getCatalog(user), getRoomLayers(user)]);
	const item = catalog.find((i) => i.id === id);
	if (!item) error(404, 'Item not found');
	const parent = item.parentId ? catalog.find((i) => i.id === item.parentId) : undefined;
	return { item, layers, parentName: parent?.name ?? null };
}

export async function collectGlimmers(user: User) {
	const w = await getWallet(user);
	if (w.claimable <= 0) return { collected: 0 };
	const [row] = await db
		.update(schema.user)
		.set({ tokensCollected: w.earned })
		.where(and(eq(schema.user.id, user.id), eq(schema.user.tokensCollected, user.tokensCollected)))
		.returning({ id: schema.user.id });
	return { collected: row ? w.claimable : 0 };
}

// Repeat the budget check in the write itself. Concurrent purchases of different items must not
// both spend the same glimmers, including a web retry and a native request arriving together.
const hasBalance = (user: User, cost: number) => sql`
	(SELECT tokens_collected FROM user WHERE id = ${user.id})
	- COALESCE((SELECT sum(price_paid) FROM owned_item WHERE user_id = ${user.id}), 0)
	- COALESCE((SELECT sum(price_paid) FROM owned_vinyl WHERE user_id = ${user.id}), 0)
	>= ${cost}`;

async function spendingError(user: User, cost: number) {
	const { balance } = await walletForSpending(user, cost);
	return balance < cost ? `You need ${glimmers(cost - balance)} more.` : null;
}

const retry = { error: 'Your cabin changed. Refresh and try again.' };

export async function buyItem(user: User, id: string) {
	const item = (await getCatalog(user)).find((i) => i.id === id);
	if (!item) error(404, 'Item not found');
	if (item.owned) return { error: 'This is already in your cabin.' };
	if (!item.available) return { error: 'This item isn’t available yet.' };
	const missing = await spendingError(user, item.price);
	if (missing) return { error: missing };
	const [row] = await db
		.insert(schema.ownedItem)
		.select(
			sql`SELECT ${user.id}, ${item.id}, ${item.price}, 1,
			${virtualNow(user.timeOffsetDays)}, 1, unixepoch() * 1000 WHERE ${hasBalance(user, item.price)}`
		)
		.onConflictDoNothing()
		.returning({ id: schema.ownedItem.itemId });
	return row ? { purchased: item.id } : retry;
}

export async function upgradeItem(user: User, id: string) {
	const layer = (await getRoomLayers(user)).find((l) => l.id === id);
	const next = layer?.upgrade?.next;
	if (!layer || !next) return { error: 'This item can’t be upgraded.' };
	if (!next.ready) return { error: `Still building – ready in ${next.daysLeft} days.` };
	const missing = await spendingError(user, next.cost);
	if (missing) return { error: missing };
	const [row] = await db
		.update(schema.ownedItem)
		.set({
			level: next.level,
			levelSince: new Date(virtualNow(user.timeOffsetDays)),
			pricePaid: sql`${schema.ownedItem.pricePaid} + ${next.cost}`
		})
		.where(
			and(
				eq(schema.ownedItem.userId, user.id),
				eq(schema.ownedItem.itemId, layer.id),
				eq(schema.ownedItem.level, next.level - 1),
				hasBalance(user, next.cost)
			)
		)
		.returning({ id: schema.ownedItem.itemId });
	return row ? { upgraded: layer.id, level: next.level, name: layer.name } : retry;
}

export async function ownsPlayer(user: User) {
	const [row] = await db
		.select({ id: schema.ownedItem.itemId })
		.from(schema.ownedItem)
		.where(
			and(eq(schema.ownedItem.userId, user.id), eq(schema.ownedItem.itemId, RECORD_PLAYER_ID))
		);
	return !!row;
}

export async function buyVinyl(user: User, id: string) {
	if (!(await ownsPlayer(user))) return { error: 'You need the record player first.' };
	const vinyl = (await getVinylShelf(user)).store.find((v) => v.id === id);
	if (!vinyl) return { error: 'This vinyl isn’t in the store.' };
	const missing = await spendingError(user, vinyl.price);
	if (missing) return { error: missing };
	const [row] = await db
		.insert(schema.ownedVinyl)
		.select(
			sql`SELECT ${user.id}, ${vinyl.id}, ${vinyl.price}, unixepoch() * 1000
			WHERE ${hasBalance(user, vinyl.price)}`
		)
		.onConflictDoNothing()
		.returning({ id: schema.ownedVinyl.vinylId });
	return row ? { bought: vinyl.id } : retry;
}

export async function setPlaying(
	user: User,
	vinylId: string | null
): Promise<{ vinylId: string | null } | { error: string }> {
	if (vinylId !== null) {
		const vinyl = (await getVinylShelf(user)).collection.find((v) => v.id === vinylId);
		if (!vinyl) return { error: 'This vinyl isn’t in your collection.' };
	}
	await db.update(schema.user).set({ vinylId }).where(eq(schema.user.id, user.id));
	return { vinylId };
}
