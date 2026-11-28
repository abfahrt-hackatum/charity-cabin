import { env } from 'cloudflare:workers';
import { sha256 } from './auth';
import type { User } from './db/schema';
import { CheckoutInProgress } from './donor-giving';
import { CHECKOUT_ORIGIN, createCheckout, retrieveNativeCheckout } from './payments';

type CheckoutRow = {
	attempt: string;
	fingerprint: string;
	expires_at: number;
	stripe_id: string | null;
};

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function configuredOrigin() {
	const url = new URL(env.NATIVE_CHECKOUT_ORIGIN);
	if (url.protocol !== 'https:' || url.origin !== url.href.slice(0, -1))
		throw new Error('Set NATIVE_CHECKOUT_ORIGIN to the public HTTPS server origin');
	return url.origin;
}

export function nativeCheckout(from: 'onboarding' | 'settings') {
	return async (user: User, amount: number, allocations: { ngoId: string; percent: number }[]) => {
		const origin = configuredOrigin();
		const fingerprint = await sha256(
			JSON.stringify([from, amount, allocations.map((a) => [a.ngoId, a.percent]).sort()])
		);
		const now = Date.now();
		const [reservation, rowQuery] = await env.DB.batch<CheckoutRow>([
			env.DB.prepare(
				'INSERT INTO native_checkout(user_id, attempt, fingerprint, expires_at) VALUES (?, ?, ?, ?) ' +
					'ON CONFLICT(user_id) DO UPDATE SET attempt = excluded.attempt, fingerprint = excluded.fingerprint, ' +
					'expires_at = excluded.expires_at, stripe_id = NULL WHERE native_checkout.expires_at <= ?'
			).bind(user.id, crypto.randomUUID(), fingerprint, now + TWO_HOURS_MS, now),
			env.DB.prepare(
				'SELECT attempt, fingerprint, expires_at, stripe_id FROM native_checkout WHERE user_id = ?'
			).bind(user.id)
		]);
		if (!reservation.success) throw new Error('Could not reserve checkout');
		const [row] = rowQuery.results;
		if (!row || row.fingerprint !== fingerprint)
			throw new CheckoutInProgress(
				'A checkout is already in progress. Finish it or wait for it to expire.'
			);
		const session = await createCheckout({
			user,
			amount,
			origin,
			from,
			native: { attempt: row.attempt, expiresAt: row.expires_at }
		});
		if (!session.url || new URL(session.url).origin !== CHECKOUT_ORIGIN)
			throw new Error('Invalid Stripe checkout URL');
		await env.DB.prepare(
			'UPDATE native_checkout SET stripe_id = ? WHERE user_id = ? AND attempt = ?'
		)
			.bind(session.id, user.id, row.attempt)
			.run();
		return session.url;
	};
}

export async function nativeCheckoutStatus(user: User) {
	const row = await env.DB.prepare(
		'SELECT attempt, fingerprint, expires_at, stripe_id FROM native_checkout WHERE user_id = ?'
	)
		.bind(user.id)
		.first<CheckoutRow>();
	if (!row) return { status: 'none' as const };
	if (!row.stripe_id)
		return { status: Date.now() >= row.expires_at ? ('expired' as const) : ('pending' as const) };
	return { status: await retrieveNativeCheckout(user, row.stripe_id) };
}
