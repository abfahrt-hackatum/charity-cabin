import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import demoResetSql from '../../../scripts/demo-reset.sql?raw';
import maxedResetSql from '../../../scripts/maxed-reset.sql?raw';
import { db, schema } from './db';
import { hashPassword } from './password';
import { paymentConfig } from './payments';

/**
 * Pitch deck helpers (/pitch). The deck's phone is a live iframe of the app; it switches between
 * three demo accounts ("personas"), each reset to its state whenever the phone switches to it:
 *  * `maxed`: every item at its top level, 13 months in (first and last slide, maxed-reset.sql);
 *  * `fresh`: just registered, goes through onboarding;
 *  * `demo`: demo@charitycabin.app, 4 months in, half furnished (demo-reset.sql).
 * Only available where payments are skippable (demo).
 */
export const PERSONAS = { maxed: 'pitch-maxed', fresh: 'pitch-fresh', demo: 'demo-donor' } as const;
export type Persona = keyof typeof PERSONAS;
export const isPersona = (who: string | null): who is Persona => !!who && who in PERSONAS;

export const pitchEnabled = () => paymentConfig().skippable;

/**
 * Payment settings for a user. The pitch's fresh persona always uses the mocked flow, so the
 * live demo's main button is "Start donating" and never leaves the app for Stripe Checkout.
 */
export const paymentsFor = (userId: string | undefined) =>
	userId === PERSONAS.fresh && pitchEnabled()
		? { enabled: false, skippable: true }
		: paymentConfig();

/** Puts the fresh persona back to "just registered" (it is created on first use). */
export async function resetFreshPersona() {
	const id = PERSONAS.fresh;
	const blank = {
		monthlyAmount: 0,
		subscriptionStart: null,
		timeOffsetDays: 0,
		tokensCollected: 0,
		signupBonus: 0,
		// signs up today with nothing unread
		newsSeenAt: new Date(),
		stripeCustomerId: null,
		stripeSubscriptionId: null
	};
	const [existing] = await db
		.select({ id: schema.user.id })
		.from(schema.user)
		.where(eq(schema.user.id, id));
	if (!existing) {
		await db.insert(schema.user).values({
			id,
			email: 'pitch-fresh@charitycabin.app',
			name: 'Sam',
			// nobody logs in with a password: the deck creates the session
			passwordHash: await hashPassword(crypto.randomUUID()),
			...blank
		});
		return;
	}
	await db.batch([
		db.delete(schema.allocation).where(eq(schema.allocation.userId, id)),
		db.delete(schema.donation).where(eq(schema.donation.userId, id)),
		db.delete(schema.ownedItem).where(eq(schema.ownedItem.userId, id)),
		db.update(schema.user).set(blank).where(eq(schema.user.id, id))
	]);
}

/** Runs a reset script (the same files as `npm run demo:reset`), so both stay in sync. */
async function runSql(sql: string) {
	const statements = sql
		.split('\n')
		.filter((line) => !line.trim().startsWith('--'))
		.join('\n')
		.split(/;\s*(?:\n|$)/)
		.map((s) => s.trim())
		.filter(Boolean);
	await env.DB.batch(statements.map((s) => env.DB.prepare(s)));
}

/** Puts a persona back into its pitch state. */
export function resetPersona(who: Persona) {
	if (who === 'fresh') return resetFreshPersona();
	return runSql(who === 'maxed' ? maxedResetSql : demoResetSql);
}
