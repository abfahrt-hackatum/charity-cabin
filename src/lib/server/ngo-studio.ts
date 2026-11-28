import { error } from '@sveltejs/kit';
import { and, asc, count, countDistinct, desc, eq, isNotNull, isNull, sql, sum } from 'drizzle-orm';
import { getSprites } from './account';
import { itemSprites, parseAssetForm, storeSprites } from './assets';
import { db, schema } from './db';
import { publicItem, type NewsPost } from './db/schema';
import { discardUpload, storeUpload } from './media';
import { text } from './ngo';

export async function getNgo(id: string) {
	const [ngo] = await db.select().from(schema.ngo).where(eq(schema.ngo.id, id));
	if (!ngo) error(404, 'NGO not found');
	return ngo;
}

export async function studioDashboard(ngoId: string) {
	const [[totals], [active], perDonor, [posts], [rewards]] = await Promise.all([
		db
			.select({
				cents: sum(schema.donation.amountCents).mapWith(Number),
				donors: countDistinct(schema.donation.userId)
			})
			.from(schema.donation)
			.where(eq(schema.donation.ngoId, ngoId)),
		db.select({ n: count() }).from(schema.allocation).where(eq(schema.allocation.ngoId, ngoId)),
		db
			.select({ months: count() })
			.from(schema.donation)
			.where(eq(schema.donation.ngoId, ngoId))
			.groupBy(schema.donation.userId),
		db.select({ n: count() }).from(schema.newsPost).where(eq(schema.newsPost.ngoId, ngoId)),
		db
			.select({ n: count() })
			.from(schema.item)
			.where(and(eq(schema.item.ngoId, ngoId), isNotNull(schema.item.requiredMonths)))
	]);
	const buckets = [
		{ label: '1–2 months', min: 1, max: 2 },
		{ label: '3–5 months', min: 3, max: 5 },
		{ label: '6–11 months', min: 6, max: 11 },
		{ label: '12+ months', min: 12, max: Infinity }
	].map((b) => ({
		...b,
		n: perDonor.filter((d) => d.months >= b.min && d.months <= b.max).length
	}));
	return {
		stats: {
			totalCents: totals?.cents ?? 0,
			donors: totals?.donors ?? 0,
			activeSupporters: active?.n ?? 0,
			posts: posts?.n ?? 0,
			rewards: rewards?.n ?? 0
		},
		buckets
	};
}

type ImpactUnit = { costCents: number | null; one: string; many: string; source: string };

export async function setImpactUnit(
	ngoId: string,
	{ costCents, one, many, source }: ImpactUnit
): Promise<{ error: string } | { impactSaved: true }> {
	one = one.trim().slice(0, 80);
	many = many.trim().slice(0, 80) || one;
	source = source.trim().slice(0, 500);
	if (costCents !== null && (!Number.isSafeInteger(costCents) || costCents <= 0 || !one))
		return { error: 'Add a cost above 0 € and what one unit is.' };
	if (source) {
		try {
			const url = new URL(source);
			if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
				return { error: 'The source must be a web link (https://…).' };
		} catch {
			return { error: 'The source must be a web link (https://…).' };
		}
	}
	await db
		.update(schema.ngo)
		.set(
			costCents === null
				? { impactCents: null, impactUnitOne: null, impactUnit: null, impactSource: null }
				: {
						impactCents: costCents,
						impactUnitOne: one,
						impactUnit: many,
						impactSource: source || null
					}
		)
		.where(eq(schema.ngo.id, ngoId));
	return { impactSaved: true as const };
}

const race = { error: 'This record changed. Refresh and try again.', status: 409 } as const;
type EditFailure = { error: string; status?: 409 };

const postOwner = (ngoId: string, id: string) =>
	and(eq(schema.newsPost.id, id), eq(schema.newsPost.ngoId, ngoId));

export async function getPost(ngoId: string, id: string) {
	const [post] = await db.select().from(schema.newsPost).where(postOwner(ngoId, id));
	if (!post) error(404, 'Post not found');
	return post;
}

export function getPosts(ngoId: string, page?: { limit: number; offset: number }) {
	const query = db
		.select()
		.from(schema.newsPost)
		.where(eq(schema.newsPost.ngoId, ngoId))
		.orderBy(desc(schema.newsPost.createdAt), asc(schema.newsPost.id));
	return page ? query.limit(page.limit).offset(page.offset) : query;
}

export async function savePost(
	ngoId: string,
	authorId: string,
	data: FormData,
	id?: string
): Promise<EditFailure | { post: NewsPost }> {
	const current = id ? await getPost(ngoId, id) : null;
	const title = text(data, 'title');
	const body = text(data, 'body');
	if (!title || !body) return { error: 'Please add a title and some text.' };
	const image = await storeUpload(data.get('image'), `news/${ngoId}`, [
		'image/png',
		'image/jpeg',
		'image/webp'
	]);
	if (image && 'error' in image) return { error: image.error };
	const replace = !!image || !!data.get('removeImage');
	const oldImage = current?.imageUrl ?? null;
	const fields = { title: title.slice(0, 120), body: body.slice(0, 4000) };
	const imageUrl = image?.url ?? null;
	const unchangedImage =
		oldImage === null ? isNull(schema.newsPost.imageUrl) : eq(schema.newsPost.imageUrl, oldImage);
	let post;
	try {
		[post] = current
			? await db
					.update(schema.newsPost)
					.set({ ...fields, ...(replace ? { imageUrl } : {}), updatedAt: new Date() })
					.where(and(postOwner(ngoId, current.id), replace ? unchangedImage : undefined))
					.returning()
			: await db
					.insert(schema.newsPost)
					.values({ ...fields, imageUrl, ngoId, authorId })
					.returning();
	} catch (cause) {
		await discardUpload(image?.url);
		throw cause;
	}
	if (!post) {
		await discardUpload(image?.url);
		return race;
	}
	if (replace) await discardUpload(oldImage);
	return { post };
}

export async function deletePost(ngoId: string, id: string) {
	const [post] = await db.delete(schema.newsPost).where(postOwner(ngoId, id)).returning();
	if (!post) error(404, 'Post not found');
	await discardUpload(post.imageUrl);
}

const assetOwner = (ngoId: string, id: string) =>
	and(eq(schema.item.id, id), eq(schema.item.ngoId, ngoId), isNotNull(schema.item.requiredMonths));

async function storedAsset(ngoId: string, id: string) {
	const [item] = await db.select().from(schema.item).where(assetOwner(ngoId, id));
	if (!item) error(404, 'Reward not found');
	return { item, sprites: await itemSprites(item.id) };
}

export async function getAsset(ngoId: string, id: string) {
	const { item, sprites } = await storedAsset(ngoId, id);
	return { ...publicItem(item), sprites };
}

export async function getAssets(ngoId: string) {
	const [items, sprites] = await Promise.all([
		db
			.select({ item: schema.item, owners: count(schema.ownedItem.userId) })
			.from(schema.item)
			.leftJoin(schema.ownedItem, eq(schema.ownedItem.itemId, schema.item.id))
			.where(and(eq(schema.item.ngoId, ngoId), isNotNull(schema.item.requiredMonths)))
			.groupBy(schema.item.id)
			.orderBy(asc(schema.item.requiredMonths), asc(schema.item.id)),
		getSprites()
	]);
	return {
		items: items.map((r) => ({
			...publicItem(r.item),
			url: sprites.get(r.item.id)?.[0]?.url ?? '',
			owners: r.owners
		}))
	};
}

export async function saveAsset(
	ngoId: string,
	data: FormData,
	id?: string
): Promise<EditFailure | { asset: Awaited<ReturnType<typeof getAsset>> }> {
	const current = id ? await storedAsset(ngoId, id) : null;
	const fields = parseAssetForm(data);
	if ('error' in fields) return { error: fields.error };
	const thumb = await storeUpload(data.get('thumb'), `items/${ngoId}`, [
		'image/png',
		'image/svg+xml',
		'image/webp'
	]);
	if (thumb && 'error' in thumb) return { error: thumb.error };
	let art;
	try {
		art = await storeSprites(data, ngoId, current?.sprites);
	} catch (cause) {
		await discardUpload(thumb?.url);
		throw cause;
	}
	if ('error' in art) {
		await discardUpload(thumb?.url);
		return { error: art.error };
	}
	const itemId = current?.item.id ?? crypto.randomUUID();
	const editRevision = crypto.randomUUID();
	const replace = !!thumb || !!data.get('removeThumb');
	const oldThumb = current?.item.thumbUrl ?? null;
	const thumbUrl = replace ? (thumb?.url ?? null) : oldThumb;
	const oldUrls = new Set(current?.sprites.map((sprite) => sprite.url));
	const discardNew = () =>
		Promise.all([
			discardUpload(thumb?.url),
			...art.sprites
				.filter((sprite) => !oldUrls.has(sprite.url))
				.map((sprite) => discardUpload(sprite.url))
		]);
	const sameRevision = current?.item.editRevision
		? eq(schema.item.editRevision, current.item.editRevision)
		: isNull(schema.item.editRevision);
	const write = { ...fields, thumbUrl, editRevision };
	const saveItem = current
		? db
				.update(schema.item)
				.set(write)
				.where(and(assetOwner(ngoId, itemId), sameRevision))
				.returning({ id: schema.item.id })
		: db
				.insert(schema.item)
				.values({ ...write, id: itemId, ngoId, sort: 1000 })
				.returning({ id: schema.item.id });

	// The new revision is unique to this mutation. If the first statement lost a concurrent edit,
	// neither sprite statement can select the gate, so the winner's art remains intact.
	const saved = sql`EXISTS (SELECT 1 FROM item WHERE id = ${itemId} AND edit_revision = ${editRevision})`;
	const sprites = sql.join(
		art.sprites.map(
			({ level, url, x, y, w, h, offsets }) =>
				sql`SELECT ${itemId}, ${level}, ${url}, ${x}, ${y}, ${w}, ${h},
			${offsets ? JSON.stringify(offsets) : null} WHERE ${saved}`
		),
		sql` UNION ALL `
	);
	let rows;
	try {
		[rows] = await db.batch([
			saveItem,
			db.delete(schema.itemSprite).where(and(eq(schema.itemSprite.itemId, itemId), saved)),
			db.insert(schema.itemSprite).select(sprites)
		]);
	} catch (cause) {
		await discardNew();
		throw cause;
	}
	if (!rows.length) {
		await discardNew();
		return race;
	}
	await Promise.all([
		...(replace ? [discardUpload(oldThumb)] : []),
		...art.replaced.map(discardUpload)
	]);
	return { asset: await getAsset(ngoId, itemId) };
}
