import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import demoResetSql from '../../../scripts/demo-reset.sql?raw';
import { db, schema } from './db';
import { hashPassword } from './password';
import { paymentConfig } from './payments';

/**
 * Pitch deck helpers (/pitch). The deck's phone is a live iframe of the app; it switches between
 * two demo accounts ("personas"): a fresh one that goes through onboarding, and the furnished
 * demo account from scripts/demo-reset.sql. Only available where payments are skippable (demo).
 */
export const PERSONAS = { demo: 'demo-donor', fresh: 'pitch-fresh' } as const;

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
		newsSeenAt: null,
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

/** Runs scripts/demo-reset.sql (the same file as `npm run demo:reset`), so both stay in sync. */
export async function resetDemoPersona() {
	const statements = demoResetSql
		.split('\n')
		.filter((line) => !line.trim().startsWith('--'))
		.join('\n')
		.split(/;\s*(?:\n|$)/)
		.map((s) => s.trim())
		.filter(Boolean);
	await env.DB.batch(statements.map((s) => env.DB.prepare(s)));
}
