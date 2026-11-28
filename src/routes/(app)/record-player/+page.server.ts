import { error, fail, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { RECORD_PLAYER_ID } from '#lib/cabin/canvas.js';
import { glimmers } from '#lib/domain.js';
import { getVinylShelf, walletForSpending } from '#lib/server/account.js';
import { db, schema } from '#lib/server/db/index.js';
import type { User } from '#lib/server/db/schema.js';
import type { Actions, PageServerLoad } from './$types';

async function ownsPlayer(user: User) {
	const [row] = await db
		.select({ id: schema.ownedItem.itemId })
		.from(schema.ownedItem)
		.where(
			and(eq(schema.ownedItem.userId, user.id), eq(schema.ownedItem.itemId, RECORD_PLAYER_ID))
		);
	return !!row;
}

const backToRoom = (vinylId: string) => `/room?vinyl=${encodeURIComponent(vinylId)}`;

export const load: PageServerLoad = async ({ locals }) => {
	const user = locals.user!;
	// the record player page only makes sense once the player is in the cabin
	if (!(await ownsPlayer(user))) redirect(303, `/shop/${RECORD_PLAYER_ID}`);
	return await getVinylShelf(user);
};

export const actions = {
	/** Buys a vinyl from the store; it goes into the collection ("My vinyls"). */
	buy: async ({ locals, request }) => {
		const user = locals.user;
		if (!user) error(401);
		const id = (await request.formData()).get('vinyl');
		if (!(await ownsPlayer(user))) return fail(400, { error: 'You need the record player first.' });
		const vinyl = (await getVinylShelf(user)).store.find((v) => v.id === id);
		if (!vinyl) return fail(400, { error: 'This vinyl isn’t in the store.' });
		const { balance } = await walletForSpending(user, vinyl.price);
		if (balance < vinyl.price)
			return fail(400, { error: `You need ${glimmers(vinyl.price - balance)} more.` });
		await db
			.insert(schema.ownedVinyl)
			.values({ userId: user.id, vinylId: vinyl.id, pricePaid: vinyl.price })
			.onConflictDoNothing();
		return { bought: vinyl.id };
	},
	/** Puts a vinyl from the collection on the player. */
	play: async ({ locals, request }) => {
		const user = locals.user;
		if (!user) error(401);
		const id = (await request.formData()).get('vinyl');
		const vinyl = (await getVinylShelf(user)).collection.find((v) => v.id === id);
		if (!vinyl) return fail(400, { error: 'This vinyl isn’t in your collection.' });
		await db.update(schema.user).set({ vinylId: vinyl.id }).where(eq(schema.user.id, user.id));
		redirect(303, backToRoom(vinyl.id));
	},
	/** Takes the vinyl off the player (it stays in the collection). */
	stop: async ({ locals }) => {
		const user = locals.user;
		if (!user) error(401);
		await db.update(schema.user).set({ vinylId: null }).where(eq(schema.user.id, user.id));
		return { stopped: true };
	}
} satisfies Actions;
