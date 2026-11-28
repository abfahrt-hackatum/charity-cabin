import { env } from 'cloudflare:workers';
import { eq, max } from 'drizzle-orm';
import Stripe from 'stripe';
import { splitDonation, virtualNow, signupBonus } from '#lib/domain.js';
import { getAllocations, userClock } from './account';
import { db, schema } from './db';
import type { User } from './db/schema';

/**
 * Payments via Stripe Checkout (subscription mode).
 *
 * - Without the `STRIPE_SECRET_KEY` secret, payments are mocked (staging, local dev).
 * - With `PAYMENTS_SKIPPABLE = "true"`, donors may skip the payment step even when Stripe is on.
 *
 * The monthly gift is one subscription with a single item whose price is created inline
 * (`price_data`), so any whole-euro amount works without managing Price objects.
 *
 * Donation rows of Stripe donors come from paid invoices (`recordInvoice`); mocked or skipped
 * donors get them from the demo clock instead (`syncDonations`).
 */

// typed as string, but unset (undefined) when the secret is not configured
const secretKey = (): string | undefined => env.STRIPE_SECRET_KEY || undefined;

let client: Stripe | undefined;
function stripe() {
	const key = secretKey();
	if (!key) throw new Error('Stripe is not configured');
	return (client ??= new Stripe(key));
}

export function paymentConfig() {
	const enabled = !!secretKey();
	return {
		/** Real payments via Stripe. */
		enabled,
		/** Donor may continue without paying. */
		skippable: !enabled || String(env.PAYMENTS_SKIPPABLE) === 'true'
	};
}

/** Our own product for the monthly donation (Checkout's auto-created ones can't get new prices). */
const PRODUCT_ID = 'charity_cabin_gift';
async function giftProduct() {
	const s = stripe();
	try {
		await s.products.retrieve(PRODUCT_ID);
	} catch {
		await s.products.create({ id: PRODUCT_ID, name: 'Charity Cabin monthly donation' });
	}
	return PRODUCT_ID;
}

/** Where Checkout sessions live (allowed as an external redirect target). */
export const CHECKOUT_ORIGIN = 'https://checkout.stripe.com';

/** Starts a Stripe Checkout session for a monthly donation and returns its URL. */
export async function startCheckout(opts: {
	user: User;
	amount: number;
	origin: string;
	/** Where the donor came from: decides where they return to. */
	from: 'onboarding' | 'settings';
	native?: { attempt: string; expiresAt: number };
}) {
	const session = await createCheckout(opts);
	if (!session.url) throw new Error('Stripe did not return a checkout URL');
	return session.url;
}

export async function createCheckout(opts: {
	user: User;
	amount: number;
	origin: string;
	from: 'onboarding' | 'settings';
	native?: { attempt: string; expiresAt: number };
}) {
	const { user, amount, origin, from, native } = opts;
	const back = from === 'onboarding' ? '/onboarding' : '/settings';
	return await stripe().checkout.sessions.create(
		{
			mode: 'subscription',
			// donations are not a digital product: no Stripe "Managed Payments" (on by default)
			managed_payments: { enabled: false },
			client_reference_id: user.id,
			...(user.stripeCustomerId
				? { customer: user.stripeCustomerId }
				: { customer_email: user.email }),
			line_items: [
				{
					quantity: 1,
					price_data: {
						currency: 'eur',
						unit_amount: amount * 100,
						recurring: { interval: 'month' },
						product_data: { name: 'Charity Cabin monthly donation' }
					}
				}
			],
			metadata: {
				userId: user.id,
				amount: String(amount),
				...(native ? { nativeAttempt: native.attempt } : {})
			},
			subscription_data: { metadata: { userId: user.id } },
			...(native ? { expires_at: Math.floor(native.expiresAt / 1000) } : {}),
			success_url: native
				? `${origin}/payments/native-return?result=completed`
				: `${origin}/payments/return?from=${from}&session_id={CHECKOUT_SESSION_ID}`,
			cancel_url: native
				? `${origin}/payments/native-return?result=canceled`
				: `${origin}${back}?payment=canceled`
		},
		native ? { idempotencyKey: native.attempt } : undefined
	);
}

export async function retrieveNativeCheckout(user: User, id: string) {
	const session = await stripe().checkout.sessions.retrieve(id);
	if (session.client_reference_id !== user.id)
		throw new Error('Checkout session does not belong to donor');
	if (session.status === 'complete' && session.payment_status === 'paid') {
		const subscriptionId = idOf(session.subscription);
		if (subscriptionId && !user.stripeSubscriptionId) {
			const subscription = await stripe().subscriptions.retrieve(subscriptionId);
			if (subscription.status === 'active' || subscription.status === 'trialing')
				await activateFromSession(session);
		}
		return 'completed' as const;
	}
	return session.status === 'expired' ? ('expired' as const) : ('pending' as const);
}

const idOf = (x: string | { id: string } | null | undefined) =>
	typeof x === 'string' ? x : (x?.id ?? null);

/**
 * Activates the monthly gift from a completed Checkout session: stores the Stripe ids, starts the
 * subscription clock and records the first invoice. Idempotent, so the return page and the
 * `checkout.session.completed` webhook can both call it. Returns false if the session is not paid.
 */
async function activateFromSession(session: Stripe.Checkout.Session) {
	const userId = session.client_reference_id;
	const customerId = idOf(session.customer);
	const subscriptionId = idOf(session.subscription);
	const amount = Number(session.metadata?.amount);
	if (
		session.status !== 'complete' ||
		session.payment_status !== 'paid' ||
		!userId ||
		!customerId ||
		!subscriptionId
	)
		return false;
	if (!Number.isInteger(amount) || amount < 1) return false;

	const [user] = await db.select().from(schema.user).where(eq(schema.user.id, userId));
	if (!user) return false;
	const changes = {
		monthlyAmount: amount,
		stripeCustomerId: customerId,
		stripeSubscriptionId: subscriptionId,
		subscriptionStart: user.subscriptionStart ?? new Date(virtualNow(user.timeOffsetDays)),
		// welcome gift the first time giving starts (only after a successful payment)
		signupBonus: signupBonus(user, amount)
	};
	// An out-of-order checkout replay must never roll back a later price change.
	if (user.stripeSubscriptionId !== subscriptionId) {
		if (session.metadata?.nativeAttempt && user.stripeSubscriptionId) return false;
		await db.update(schema.user).set(changes).where(eq(schema.user.id, user.id));
	}

	// the first month is paid during Checkout: record it now, so it works even without webhooks
	const invoiceId = idOf(session.invoice);
	if (invoiceId) await recordInvoice(await stripe().invoices.retrieve(invoiceId));
	return true;
}

/** Return page: verifies that the Checkout session belongs to this user and activates the gift. */
export async function confirmCheckout(user: User, sessionId: string) {
	try {
		const session = await stripe().checkout.sessions.retrieve(sessionId);
		if (session.client_reference_id !== user.id) return false;
		return await activateFromSession(session);
	} catch (e) {
		console.error('Stripe checkout confirmation failed', e);
		return false;
	}
}

/** The donor an invoice belongs to (subscription metadata, else the stored subscription id). */
async function invoiceUser(invoice: Stripe.Invoice) {
	const details = invoice.parent?.subscription_details;
	const userId = details?.metadata?.userId;
	const subscriptionId = idOf(details?.subscription);
	if (!userId && !subscriptionId) return null;
	const [user] = await db
		.select()
		.from(schema.user)
		.where(
			userId ? eq(schema.user.id, userId) : eq(schema.user.stripeSubscriptionId, subscriptionId!)
		);
	return user ?? null;
}

/**
 * Records a paid invoice as one donation month: one row per NGO, split by the donor's current
 * allocation. The month is the next unpaid one, but never behind the donor's current month.
 * Calling it twice for the same invoice does nothing (unique index on invoice + NGO).
 */
export async function recordInvoice(invoice: Stripe.Invoice) {
	if (invoice.status !== 'paid' || invoice.amount_paid <= 0) return;
	const user = await invoiceUser(invoice);
	if (!user) {
		console.warn('Stripe invoice without a known donor', invoice.id);
		return;
	}
	const [{ last }] = await db
		.select({ last: max(schema.donation.monthIndex) })
		.from(schema.donation)
		.where(eq(schema.donation.userId, user.id));
	const currentMonth = userClock(user)?.currentMonth ?? 1;
	const monthIndex = Math.max((last ?? 0) + 1, currentMonth);
	const parts = splitDonation(invoice.amount_paid / 100, await getAllocations(user.id));
	if (!parts.length) return;
	const paidAt = invoice.status_transitions.paid_at;
	await db
		.insert(schema.donation)
		.values(
			parts.map((p) => ({
				userId: user.id,
				ngoId: p.ngoId,
				monthIndex,
				amountCents: p.amountCents,
				stripeInvoiceId: invoice.id,
				createdAt: paidAt ? new Date(paidAt * 1000) : new Date()
			}))
		)
		.onConflictDoNothing();
}

/**
 * Stripe webhook: verifies the signature and handles the events we subscribe to.
 * Returns the HTTP status for Stripe (2xx = handled, Stripe retries anything else).
 */
export async function handleWebhook(request: Request) {
	const secret = env.STRIPE_WEBHOOK_SECRET;
	const signature = request.headers.get('stripe-signature');
	if (!secretKey() || !secret) return 503;
	if (!signature) return 400;
	let event: Stripe.Event;
	try {
		event = await stripe().webhooks.constructEventAsync(
			await request.text(),
			signature,
			secret,
			undefined,
			Stripe.createSubtleCryptoProvider()
		);
	} catch (e) {
		console.error('Stripe webhook signature check failed', e);
		return 400;
	}

	switch (event.type) {
		case 'checkout.session.completed':
			// donor may have closed the tab before reaching the return page
			if (event.data.object.mode === 'subscription') await activateFromSession(event.data.object);
			break;
		case 'invoice.paid':
			// every monthly renewal (and the first invoice, if the return page was missed)
			await recordInvoice(event.data.object);
			break;
		case 'customer.subscription.deleted':
			// canceled (by the donor, in the dashboard or after failed payments): stop the gift
			await db
				.update(schema.user)
				.set({ stripeSubscriptionId: null })
				.where(eq(schema.user.stripeSubscriptionId, event.data.object.id));
			break;
	}
	return 200;
}

/**
 * The donor's running subscription: current monthly amount (euros) and when the next payment is
 * due. Null if there is none (never set up, canceled or expired).
 */
export async function liveSubscription(user: User) {
	if (!user.stripeSubscriptionId) return null;
	const sub = await stripe().subscriptions.retrieve(user.stripeSubscriptionId);
	if (['canceled', 'incomplete_expired'].includes(sub.status)) return null;
	const item = sub.items.data[0];
	return {
		id: sub.id,
		itemId: item.id,
		amount: (item.price.unit_amount ?? 0) / 100,
		/** Next payment (ms timestamp); a new amount is charged from then on. */
		nextPayment: item.current_period_end * 1000
	};
}

/**
 * Switches a running subscription to a new monthly amount. No proration: the new amount is charged
 * from the next payment on. Only call it after the donor confirmed the change.
 */
export async function changeSubscriptionAmount(
	sub: NonNullable<Awaited<ReturnType<typeof liveSubscription>>>,
	amount: number
) {
	if (sub.amount === amount) return;
	await stripe().subscriptions.update(sub.id, {
		items: [
			{
				id: sub.itemId,
				price_data: {
					currency: 'eur',
					product: await giftProduct(),
					unit_amount: amount * 100,
					recurring: { interval: 'month' }
				}
			}
		],
		proration_behavior: 'none'
	});
}
