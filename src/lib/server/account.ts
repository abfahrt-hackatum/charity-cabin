import { and, asc, count, desc, eq, gt, inArray, max, sql, sum } from 'drizzle-orm';
import {
	clock,
	DAY_MS,
	earnedTokens,
	loyaltyProgress,
	maxLevel,
	pickOffers,
	splitDonation,
	virtualNow,
	wallet,
	upgradeState,
	type Clock,
	type UpgradeState
} from '#lib/domain.js';
import { db, schema } from './db';
import { publicItem, type Item, type User } from './db/schema';
import {
	RECORD_PLAYER_ID,
	spriteAt,
	type Box,
	type Sprite,
	type VinylArt
} from '#lib/cabin/canvas.js';

const MAX_MONTHS_PER_SYNC = 240;

export function userClock(user: User): Clock | null {
	if (!user.subscriptionStart) return null;
	return clock(user.subscriptionStart.getTime(), virtualNow(user.timeOffsetDays));
}

export function getAllocations(userId: string) {
	return (
		db
			.select({ ngoId: schema.allocation.ngoId, percent: schema.allocation.percent })
			.from(schema.allocation)
			.where(eq(schema.allocation.userId, userId))
			// biggest share first, everywhere the split is listed
			.orderBy(desc(schema.allocation.percent), asc(schema.allocation.ngoId))
	);
}

/**
 * Mock payments: makes sure there is one donation row per NGO for every donation month
 * that has started (by the user's virtual clock), using the current allocation.
 * Stripe donors get their rows from paid invoices, plus simulated ones for skipped-ahead months.
 */
export async function syncDonations(user: User) {
	const c = userClock(user);
	if (!c || user.monthlyAmount <= 0) return;
	if (user.stripeCustomerId && user.timeOffsetDays <= 0) return;
	const [{ last }] = await db
		.select({ last: max(schema.donation.monthIndex) })
		.from(schema.donation)
		.where(eq(schema.donation.userId, user.id));
	const from = (last ?? 0) + 1;
	if (from > c.currentMonth) return;
	const parts = splitDonation(user.monthlyAmount, await getAllocations(user.id));
	if (!parts.length) return;
	const rows = [];
	for (let m = from; m <= Math.min(c.currentMonth, from + MAX_MONTHS_PER_SYNC); m++) {
		const createdAt = new Date(user.subscriptionStart!.getTime() + (m - 1) * 30 * 86_400_000);
		for (const p of parts)
			rows.push({
				userId: user.id,
				ngoId: p.ngoId,
				monthIndex: m,
				amountCents: p.amountCents,
				createdAt
			});
	}
	// D1 limits bound parameters per statement; insert in chunks. Another request may be syncing
	// the same months right now (unique index): its rows win, ours are skipped.
	for (let i = 0; i < rows.length; i += 15)
		await db
			.insert(schema.donation)
			.values(rows.slice(i, i + 15))
			.onConflictDoNothing();
}

export async function getWallet(user: User) {
	const c = userClock(user);
	// independent queries: one round trip to the database instead of three
	const [byMonth, [{ spentItems }], [{ spentVinyls }]] = await Promise.all([
		db
			.select({
				month: schema.donation.monthIndex,
				cents: sum(schema.donation.amountCents).mapWith(Number)
			})
			.from(schema.donation)
			.where(eq(schema.donation.userId, user.id))
			.groupBy(schema.donation.monthIndex),
		db
			.select({ spentItems: sum(schema.ownedItem.pricePaid).mapWith(Number) })
			.from(schema.ownedItem)
			.where(eq(schema.ownedItem.userId, user.id)),
		db
			.select({ spentVinyls: sum(schema.ownedVinyl.pricePaid).mapWith(Number) })
			.from(schema.ownedVinyl)
			.where(eq(schema.ownedVinyl.userId, user.id))
	]);
	const spent = (spentItems ?? 0) + (spentVinyls ?? 0);
	// monthly payouts plus the one-time welcome gift
	const earned =
		(c ? earnedTokens(new Map(byMonth.map((r) => [r.month, r.cents])), c) : 0) + user.signupBonus;
	return { earned, ...wallet({ earned, collected: user.tokensCollected, spent }) };
}

/**
 * Wallet for a purchase of `price`: when the balance is short but uncollected glimmers cover
 * it, they are collected first, so the shop and upgrades can spend everything the user has.
 */
export async function walletForSpending(user: User, price: number) {
	const w = await getWallet(user);
	if (w.balance >= price || w.spendable < price || w.claimable <= 0) return w;
	await db
		.update(schema.user)
		.set({ tokensCollected: sql`max(${schema.user.tokensCollected}, ${w.earned})` })
		.where(eq(schema.user.id, user.id));
	return { ...w, balance: w.balance + w.claimable, claimable: 0 };
}

/** Months supported per NGO (number of monthly donations made to it). */
export async function monthsPerNgo(userId: string) {
	const rows = await db
		.select({
			ngoId: schema.donation.ngoId,
			months: sql<number>`count(*)`.mapWith(Number),
			cents: sum(schema.donation.amountCents).mapWith(Number)
		})
		.from(schema.donation)
		.where(eq(schema.donation.userId, userId))
		.groupBy(schema.donation.ngoId);
	return new Map(rows.map((r) => [r.ngoId, r]));
}

/**
 * News counts as new when it was posted after the last visit to the impact page; before the
 * first visit, only the week before signing up counts (not the NGO's whole archive).
 */
export const newsSeenSince = (user: User) =>
	user.newsSeenAt ?? new Date(user.createdAt.getTime() - 7 * DAY_MS);

/** News posts from the donor's current and past NGOs since they last opened the impact page. */
export async function unreadNewsCount(user: User): Promise<number> {
	const [allocs, months] = await Promise.all([getAllocations(user.id), monthsPerNgo(user.id)]);
	const ngoIds = [...new Set([...allocs.map((a) => a.ngoId), ...months.keys()])];
	if (!ngoIds.length) return 0;
	const [{ n }] = await db
		.select({ n: count() })
		.from(schema.newsPost)
		.where(
			and(
				inArray(schema.newsPost.ngoId, ngoIds),
				gt(schema.newsPost.createdAt, newsSeenSince(user))
			)
		);
	return n;
}

/** Room contents: placed items keyed by slot. */
export async function getOwnedItems(userId: string) {
	return db
		.select({
			item: schema.item,
			placed: schema.ownedItem.placed,
			level: schema.ownedItem.level,
			levelSince: schema.ownedItem.levelSince,
			createdAt: schema.ownedItem.createdAt
		})
		.from(schema.ownedItem)
		.innerJoin(schema.item, eq(schema.ownedItem.itemId, schema.item.id))
		.where(eq(schema.ownedItem.userId, userId))
		.orderBy(asc(schema.ownedItem.createdAt));
}

export type RoomLayer = {
	id: string;
	url: string;
	name: string;
	z: number;
	box: Box;
	/** Only for owned items in the user's room. */
	upgrade?: UpgradeState;
	/** For NGO loyalty items: where it comes from and what unlocked it. */
	exclusive?: NgoExclusiveInfo;
	/** For the record player: the vinyl on it (null = empty platter). */
	vinyl?: VinylArt | null;
};

export type NgoExclusiveInfo = {
	ngoName: string;
	color: string;
	logoUrl: string | null;
	requiredMonths: number;
};

/** Art of every item, by item id (levels in ascending order). */
export async function getSprites(): Promise<Map<string, Sprite[]>> {
	const rows = await db.select().from(schema.itemSprite).orderBy(asc(schema.itemSprite.level));
	const byItem = new Map<string, Sprite[]>();
	for (const { itemId, ...sprite } of rows) {
		const list = byItem.get(itemId) ?? [];
		list.push(sprite);
		byItem.set(itemId, list);
	}
	return byItem;
}

/**
 * An item drawn at a level. Items resting on a parent move with the parent's art: `parentLevel`
 * is the level the parent is drawn at.
 */
export function toLayer(
	i: Item,
	sprites: Sprite[],
	level = 1,
	parentLevel?: number | null
): RoomLayer | null {
	const art = spriteAt(sprites, level, parentLevel);
	return art && { id: i.id, name: i.name, z: i.z, ...art };
}

/** All active catalog items as layers at level 1 (NGO studio preview). */
export async function getCatalogLayers(): Promise<RoomLayer[]> {
	const [items, sprites] = await Promise.all([
		db.select().from(schema.item).where(eq(schema.item.active, true)),
		getSprites()
	]);
	return items
		.map((i) => toLayer(i, sprites.get(i.id) ?? [], 1, i.parentId ? 1 : null))
		.filter((l): l is RoomLayer => !!l);
}

/** Everything the donor owns, drawn in the room (sorted by the Room component). */
export async function getRoomLayers(user: User): Promise<RoomLayer[]> {
	const [owned, onPlayer, sprites] = await Promise.all([
		getOwnedItems(user.id),
		vinylOnPlayer(user),
		getSprites()
	]);
	const now = virtualNow(user.timeOffsetDays);
	const ngoIds = [...new Set(owned.map((o) => o.item.ngoId).filter((x): x is string => !!x))];
	const ngos = ngoIds.length
		? await db.select().from(schema.ngo).where(inArray(schema.ngo.id, ngoIds))
		: [];
	const ngoById = new Map(ngos.map((n) => [n.id, n]));
	const levelOf = new Map(owned.map((o) => [o.item.id, o.level]));
	return owned
		.filter((o) => o.placed && (!o.item.parentId || levelOf.has(o.item.parentId)))
		.flatMap((o): RoomLayer[] => {
			const art = sprites.get(o.item.id) ?? [];
			const layer = toLayer(o.item, art, o.level, levelOf.get(o.item.parentId ?? ''));
			if (!layer) return [];
			const ngo = o.item.ngoId ? ngoById.get(o.item.ngoId) : undefined;
			return [
				{
					...layer,
					exclusive:
						ngo && o.item.requiredMonths
							? {
									ngoName: ngo.shortName,
									color: ngo.color,
									logoUrl: ngo.logoUrl,
									requiredMonths: o.item.requiredMonths
								}
							: undefined,
					...(o.item.id === RECORD_PLAYER_ID ? { vinyl: onPlayer } : {}),
					upgrade: upgradeState(
						{
							level: o.level,
							levelSince: (o.levelSince ?? o.createdAt).getTime(),
							price: o.item.price,
							maxLevel: maxLevel(art)
						},
						now
					)
				}
			];
		});
}

/** Catalog with ownership, availability and loyalty state for a user. */
export async function getCatalog(user: User) {
	const [items, owned, months, allocs, sprites] = await Promise.all([
		db
			.select()
			.from(schema.item)
			.where(eq(schema.item.active, true))
			.orderBy(asc(schema.item.sort), asc(schema.item.createdAt)),
		getOwnedItems(user.id),
		monthsPerNgo(user.id),
		getAllocations(user.id),
		getSprites()
	]);
	const ngoIds = [...new Set(items.map((i) => i.ngoId).filter((x): x is string => !!x))];
	const ngos = ngoIds.length
		? await db.select().from(schema.ngo).where(inArray(schema.ngo.id, ngoIds))
		: [];
	const ngoById = new Map(ngos.map((n) => [n.id, n]));
	const ownedIds = new Set(owned.map((o) => o.item.id));
	const levelOf = new Map(owned.map((o) => [o.item.id, o.level]));
	const supported = new Set(allocs.filter((a) => a.percent > 0).map((a) => a.ngoId));
	return (
		items
			.map((item) => {
				const ngo = item.ngoId ? ngoById.get(item.ngoId) : undefined;
				const supportedMonths = item.ngoId ? (months.get(item.ngoId)?.months ?? 0) : 0;
				const loyalty =
					item.ngoId && item.requiredMonths
						? {
								ngoId: item.ngoId,
								ngoName: ngo?.shortName ?? '',
								ngoColor: ngo?.color ?? '#8A6550',
								ngoLogoUrl: ngo?.logoUrl ?? null,
								supporting: supported.has(item.ngoId),
								months: supportedMonths,
								required: item.requiredMonths,
								...loyaltyProgress(supportedMonths, item.requiredMonths)
							}
						: null;
				const owned = ownedIds.has(item.id);
				const parentMissing = !!item.parentId && !ownedIds.has(item.parentId);
				const art = sprites.get(item.id) ?? [];
				return {
					...publicItem(item),
					/** Level-1 art, placed on the parent at the level the donor has it. */
					art: spriteAt(art, 1, item.parentId ? (levelOf.get(item.parentId) ?? 1) : null),
					levels: maxLevel(art),
					owned,
					/** Can be offered in the shop right now. */
					available: !owned && !parentMissing && (!loyalty || loyalty.unlocked),
					loyalty
				};
			})
			// only exclusives of NGOs the user supports (now or in the past) or already owns
			.filter((i) => !i.loyalty || i.loyalty.supporting || i.loyalty.months > 0 || i.owned)
			.filter((i): i is typeof i & { art: { url: string; box: Box } } => !!i.art)
	);
}

export type CatalogItem = Awaited<ReturnType<typeof getCatalog>>[number];

/** The donor's current shop offers (see pickOffers). */
export async function getOffers(user: User) {
	return pickOffers(await getCatalog(user), user.id);
}

/** Vinyls with their NGO's branding, as shown on labels. */
function vinylsWithNgo() {
	return db
		.select({
			id: schema.vinyl.id,
			title: schema.vinyl.title,
			description: schema.vinyl.description,
			price: schema.vinyl.price,
			ngoId: schema.vinyl.ngoId,
			ngoName: schema.ngo.shortName,
			color: schema.ngo.color,
			logoUrl: schema.ngo.logoUrl
		})
		.from(schema.vinyl)
		.innerJoin(schema.ngo, eq(schema.vinyl.ngoId, schema.ngo.id));
}

export type VinylEntry = Awaited<ReturnType<typeof vinylsWithNgo>>[number];

/** The vinyl lying on the donor's record player (only one they own). */
export async function vinylOnPlayer(user: User): Promise<VinylArt | null> {
	if (!user.vinylId) return null;
	const [v] = await vinylsWithNgo().where(
		and(
			eq(schema.vinyl.id, user.vinylId),
			sql`exists (select 1 from ${schema.ownedVinyl} where ${schema.ownedVinyl.userId} = ${user.id} and ${schema.ownedVinyl.vinylId} = ${schema.vinyl.id})`
		)
	);
	return v
		? { id: v.id, title: v.title, ngoName: v.ngoName, color: v.color, logoUrl: v.logoUrl }
		: null;
}

/**
 * Vinyl store and collection: the store offers vinyls of the NGOs the donor supports right now
 * (biggest share first) that they don't own yet; the collection keeps everything they bought.
 */
export async function getVinylShelf(user: User) {
	const [all, owned, allocs] = await Promise.all([
		vinylsWithNgo()
			.where(eq(schema.vinyl.active, true))
			.orderBy(asc(schema.vinyl.sort), asc(schema.vinyl.title)),
		db
			.select({ vinylId: schema.ownedVinyl.vinylId, createdAt: schema.ownedVinyl.createdAt })
			.from(schema.ownedVinyl)
			.where(eq(schema.ownedVinyl.userId, user.id)),
		getAllocations(user.id)
	]);
	const ownedAt = new Map(owned.map((o) => [o.vinylId, o.createdAt.getTime()]));
	const share = new Map(allocs.filter((a) => a.percent > 0).map((a) => [a.ngoId, a.percent]));
	const store = all
		.filter((v) => !ownedAt.has(v.id) && share.has(v.ngoId))
		.sort((a, b) => share.get(b.ngoId)! - share.get(a.ngoId)!);
	// inactive vinyls stay in the collection of those who bought them
	const collection = (
		await (owned.length
			? vinylsWithNgo().where(inArray(schema.vinyl.id, [...ownedAt.keys()]))
			: Promise.resolve([] as VinylEntry[]))
	).sort((a, b) => ownedAt.get(b.id)! - ownedAt.get(a.id)!);
	const onPlayer = collection.some((v) => v.id === user.vinylId) ? user.vinylId : null;
	return { store, collection, onPlayer };
}
