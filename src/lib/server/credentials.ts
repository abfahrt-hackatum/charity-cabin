import { eq } from 'drizzle-orm';
import { db, schema } from './db';
import { hashPassword, verifyPassword } from './password';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUMMY_HASH =
	'pbkdf2$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';

export function normaliseEmail(email: string) {
	return email.trim().toLowerCase();
}

export async function authenticate(email: string, password: string) {
	const [user] = await db
		.select()
		.from(schema.user)
		.where(eq(schema.user.email, normaliseEmail(email)));
	const matches = await verifyPassword(password.trim(), user?.passwordHash ?? DUMMY_HASH);
	return matches ? (user ?? null) : null;
}

export async function registerDonor(name: string, suppliedEmail: string, password: string) {
	const email = normaliseEmail(suppliedEmail);
	name = name.trim();
	password = password.trim();
	if (!name || name.length > 40)
		return { code: 'invalid_name', message: 'Please tell us your name.' };
	if (email.length > 254 || !EMAIL.test(email))
		return { code: 'invalid_email', message: 'Please enter a valid email.' };
	if (password.length < 8 || password.length > 256)
		return { code: 'invalid_password', message: 'Your password needs 8 to 256 characters.' };

	const [user] = await db
		.insert(schema.user)
		.values({ name, email, passwordHash: await hashPassword(password) })
		.onConflictDoNothing({ target: schema.user.email })
		.returning();
	return user
		? { user }
		: { code: 'email_exists', message: 'There is already a cabin for this email.' };
}
