/**
 * The pitch deck outline: order, timing, speaker notes and what the live phone shows.
 * The slide visuals live in ./slides; this file is the single place to re-order or re-time.
 */

/** Where the phone sits on the 1920 × 1080 stage. */
export type PhoneSpot = 'hero' | 'left' | 'hidden';

/**
 * What the phone opens: a demo persona (see src/lib/server/pitch.ts) and a page of the app.
 * `maxed` = everything bought and upgraded, `fresh` = onboarding, `demo` = 4 months in.
 */
export type PhoneTarget = { who: 'maxed' | 'fresh' | 'demo'; to: string };

export type SlideId = 'intro' | 'problem' | 'solution' | 'onboarding' | 'later' | 'impact' | 'end';

export type Slide = {
	id: SlideId;
	/** Short name for the presenter view and the progress dots. */
	title: string;
	/** Speaking time budget in seconds (all slides add up to the pitch length). */
	seconds: number;
	/** Extra "next" presses that reveal parts of the slide before moving on. */
	steps: number;
	phone: {
		spot: PhoneSpot;
		target?: PhoneTarget;
		/** shown on the phone while it switches */ interlude?: string;
	};
	notes: string[];
};

export const PITCH_SECONDS = 180;

export const SLIDES: Slide[] = [
	{
		id: 'intro',
		title: 'Charity Cabin',
		seconds: 12,
		steps: 0,
		phone: { spot: 'hero', target: { who: 'maxed', to: '/room' } },
		notes: [
			'Hi, we are … and this is Charity Cabin.',
			'You donate to real charities every month, every euro helps you build your own cozy cabin, and you see the impact you create.'
		]
	},
	{
		id: 'problem',
		title: 'The problem',
		seconds: 32,
		steps: 3,
		phone: { spot: 'hidden' },
		notes: [
			'Picture a disaster relief NGO. Every month they need a certain budget, and regular donations stay below it.',
			'[next] Then an earthquake hits. Donations explode, everyone wants to help.',
			'[next] Two weeks later the news moves on. Donations fall, even below where they were.',
			'[next] You cannot hire staff or plan rebuilding with spikes. NGOs need monthly donors they can plan with.'
		]
	},
	{
		id: 'solution',
		title: 'Our solution',
		seconds: 18,
		steps: 0,
		phone: { spot: 'hidden' },
		notes: [
			'Monthly donations solve this. But a standing order is boring, so people do not stick with it.',
			'Charity Cabin turns it into a cozy game: every euro you give becomes a Glimmer, our in-app coin. Spend Glimmers on your cabin, and see what your money does for the NGOs.'
		]
	},
	{
		id: 'onboarding',
		title: 'Live: start giving',
		seconds: 45,
		steps: 0,
		phone: { spot: 'left', target: { who: 'fresh', to: '/onboarding' } },
		notes: [
			'Let me show you. I pick the causes I care about …',
			'… the app suggests real NGOs, I split my donation between them …',
			'… choose how much per month and pay with Stripe: a real monthly subscription. For the demo the test card is already filled in, so it takes one tap.',
			'My cabin is empty, but there is a welcome gift: tap Collect.'
		]
	},
	{
		id: 'later',
		title: 'Live: months later',
		seconds: 40,
		steps: 0,
		phone: {
			spot: 'left',
			target: { who: 'demo', to: '/room' },
			interlude: '4 months later'
		},
		notes: [
			'Fast forward four months of giving. The longer you give, the cozier your cabin gets.',
			'Every day new Glimmers drip in: collect them.',
			'[tap the plus on the bed] Spend them on upgrades: the bed gets cozier.',
			'[tap the WWF callout at the shop] Stay loyal and NGOs unlock exclusive items: after five months, WWF just unlocked this jungle plant. Buy it, and it shows up right in the room.'
		]
	},
	{
		id: 'impact',
		title: 'Live: impact',
		seconds: 23,
		steps: 0,
		phone: { spot: 'left', target: { who: 'demo', to: '/impact' } },
		notes: [
			'But this is more than a game. Here is my own impact: what I gave, in total and per NGO.',
			'[scroll] And what it made happen, like new stem cell donors registered, based on the NGOs’ own figures.',
			'[scroll] And news straight from the NGOs I support.'
		]
	},
	{
		id: 'end',
		title: 'Thank you',
		seconds: 10,
		steps: 0,
		phone: { spot: 'hero', target: { who: 'maxed', to: '/room' } },
		notes: [
			'Charity Cabin: steady income for NGOs, a cozy ritual for donors.',
			'Build your cabin today. Thank you!'
		]
	}
];

/** What the live phone currently shows (read from the iframe), so slide text can follow. */
export type PhoneContext = {
	path: string | null;
	onboardingStep: number | null;
	/** Text of the section heading (h2) the phone is scrolled to, null near the top. */
	section: string | null;
	/** Label of the open bottom sheet (e.g. "Fireplace: upgrade"), null when none is open. */
	sheet: string | null;
};

/**
 * A page (path prefix) of the app, optionally an onboarding step, a section heading on it or an
 * open bottom sheet whose label ends with `sheet`.
 */
export type PhoneMatch = { path: string; step?: number; section?: string; sheet?: string };

/** A line of text next to the phone. */
export type LiveItem = {
	title: string;
	/** Highlight while the phone shows this (or one of these). */
	match?: PhoneMatch | PhoneMatch[];
};

export const targetKey = (t: PhoneTarget) => `${t.who}:${t.to}`;

/** URL that logs the phone in as the persona and opens the page. */
export const targetUrl = (t: PhoneTarget) =>
	`/pitch/as?who=${t.who}&to=${encodeURIComponent(t.to)}`;

/** Messages between the deck and the presenter window (BroadcastChannel). */
export const CHANNEL = 'charity-cabin-pitch';
export type DeckState = {
	type: 'state';
	slide: number;
	step: number;
	/** ms timestamp when the talk started (first move off the title slide), null before. */
	startedAt: number | null;
	phonePath: string | null;
};
export type DeckCommand =
	| { type: 'go'; delta: 1 | -1 }
	| { type: 'goto'; slide: number }
	| { type: 'reload-phone' }
	| { type: 'reset-timer' }
	| { type: 'hello' };
