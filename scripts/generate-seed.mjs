// Generated drizzle/0001_seed.sql (iteration 1 schema with slots). Kept for reference only:
// later migrations changed the item table (see 0002_spots.sql); add new migrations instead of regenerating.
import { writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const DEMO_PASSWORD = 'cabin-demo';

const b64 = (buf) => Buffer.from(buf).toString('base64');
async function hashPassword(pw) {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, [
		'deriveBits'
	]);
	const bits = await crypto.subtle.deriveBits(
		{ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100000 },
		key,
		256
	);
	return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}
const q = (v) =>
	v === null || v === undefined
		? 'NULL'
		: typeof v === 'number'
			? String(v)
			: `'${String(v).replaceAll("'", "''")}'`;
const insert = (table, rows) =>
	rows.length
		? `INSERT INTO ${table} (${Object.keys(rows[0]).join(', ')}) VALUES\n` +
			rows
				.map(
					(r) =>
						`  (${Object.values(r)
							.map((v) => (v && typeof v === 'object' && 'raw' in v ? v.raw : q(v)))
							.join(', ')})`
				)
				.join(',\n') +
			';\n'
		: '';
const raw = (s) => ({ raw: s });

const categories = [
	{
		id: 'environment',
		name: 'Environment & Climate',
		description: 'Forests, oceans, climate and biodiversity',
		icon: 'leaf',
		sort: 1
	},
	{
		id: 'humanitarian',
		name: 'Humanitarian aid & Health',
		description: 'Emergency relief, medical care and food security',
		icon: 'heart',
		sort: 2
	},
	{
		id: 'children',
		name: 'Children & Education',
		description: "Children's rights, schooling and family care",
		icon: 'book',
		sort: 3
	},
	{
		id: 'social',
		name: 'Human rights & Social',
		description: 'Human rights and fighting poverty at home',
		icon: 'hands',
		sort: 4
	},
	{
		id: 'animals',
		name: 'Animal welfare',
		description: 'Protecting pets, farm and wild animals',
		icon: 'paw',
		sort: 5
	}
];

const ngos = [
	[
		'wwf',
		'WWF Deutschland',
		'WWF',
		'environment',
		'Protecting wildlife and wild places',
		'The World Wide Fund for Nature works to conserve nature and reduce the most pressing threats to the diversity of life on Earth.',
		'https://www.wwf.de',
		'#5E9A7C'
	],
	[
		'greenpeace',
		'Greenpeace',
		'Greenpeace',
		'environment',
		'Independent campaigning for the planet',
		'Greenpeace is an independent campaigning organisation that uses peaceful protest to protect the climate, oceans and forests.',
		'https://www.greenpeace.de',
		'#4F9A5B'
	],
	[
		'nabu',
		'NABU – Naturschutzbund Deutschland',
		'NABU',
		'environment',
		'Nature conservation in Germany',
		'NABU protects birds, insects and habitats across Germany with hands-on conservation work and environmental education.',
		'https://www.nabu.de',
		'#3F7FB0'
	],
	[
		'msf',
		'Ärzte ohne Grenzen (MSF)',
		'MSF',
		'humanitarian',
		'Medical aid where it is needed most',
		'Médecins Sans Frontières provides independent medical humanitarian aid to people affected by conflict, epidemics and disasters.',
		'https://www.aerzte-ohne-grenzen.de',
		'#D9534F'
	],
	[
		'drk',
		'Deutsches Rotes Kreuz',
		'DRK',
		'humanitarian',
		'Help for people in need, at home and abroad',
		'The German Red Cross provides disaster relief, rescue services, blood donation and social welfare in Germany and worldwide.',
		'https://www.drk.de',
		'#C8453B'
	],
	[
		'welthungerhilfe',
		'Welthungerhilfe',
		'Welthungerhilfe',
		'humanitarian',
		'For a world without hunger',
		'Welthungerhilfe fights hunger and poverty with emergency aid and long-term food security projects.',
		'https://www.welthungerhilfe.de',
		'#E39A3B'
	],
	[
		'unicef',
		'UNICEF Deutschland',
		'UNICEF',
		'children',
		'For every child',
		"UNICEF works in over 190 countries to protect children's rights, health and education.",
		'https://www.unicef.de',
		'#3D9BD8'
	],
	[
		'save-the-children',
		'Save the Children',
		'Save the Children',
		'children',
		'Giving children a healthy start',
		'Save the Children helps children grow up healthy, educated and safe, and responds to emergencies around the world.',
		'https://www.savethechildren.de',
		'#D2473C'
	],
	[
		'sos-kinderdoerfer',
		'SOS-Kinderdörfer weltweit',
		'SOS Children’s Villages',
		'children',
		'A loving home for every child',
		'SOS Children’s Villages gives children without parental care a family and supports struggling families.',
		'https://www.sos-kinderdoerfer.de',
		'#2F80C2'
	],
	[
		'amnesty',
		'Amnesty International',
		'Amnesty',
		'social',
		'Standing up for human rights',
		'Amnesty International campaigns for a world where human rights are respected for everyone.',
		'https://www.amnesty.de',
		'#E5B400'
	],
	[
		'tafel',
		'Tafel Deutschland',
		'Tafel',
		'social',
		'Rescuing food, helping people',
		'The Tafel food banks collect surplus food and pass it on to people affected by poverty in Germany.',
		'https://www.tafel.de',
		'#E07A2F'
	],
	[
		'tierschutzbund',
		'Deutscher Tierschutzbund',
		'Tierschutzbund',
		'animals',
		'Animal protection across Germany',
		'The German Animal Welfare Federation supports animal shelters and campaigns for better animal protection laws.',
		'https://www.tierschutzbund.de',
		'#8B6BB8'
	],
	[
		'vier-pfoten',
		'VIER PFOTEN',
		'Four Paws',
		'animals',
		'Help for animals under human influence',
		'FOUR PAWS rescues animals in need and runs sanctuaries for bears, big cats and orangutans.',
		'https://www.vier-pfoten.de',
		'#7DA548'
	]
].map(([id, name, shortName, categoryId, tagline, description, website, color]) => ({
	id,
	name,
	short_name: shortName,
	category_id: categoryId,
	tagline,
	description,
	website,
	color
}));

let sort = 0;
const it = (id, name, description, price, slot, ngo = null, months = null) => ({
	id,
	name,
	description,
	price,
	slot,
	layer_url: `/cabin/items/${id}.svg`,
	thumb_url: null,
	ngo_id: ngo,
	required_months: months,
	active: 1,
	sort: sort++
});
const items = [
	it('armchair', 'Armchair', 'A soft sage armchair for slow mornings.', 30, 'seat'),
	it('bean-bag', 'Bean bag', 'Sink in and stay a while.', 25, 'seat'),
	it('cozy-bed', 'Cozy bed', 'Fresh sheets and a sage blanket.', 45, 'bed'),
	it('side-table', 'Side table', 'A little walnut table with a tiny plant.', 18, 'table'),
	it('record-player', 'Record player', 'Warm crackle for rainy afternoons.', 30, 'table'),
	it('terracotta-rug', 'Terracotta rug', 'A warm square rug right under Mochi.', 15, 'rug'),
	it('round-rug', 'Round rug', 'A dusty periwinkle circle rug.', 20, 'rug'),
	it('floor-lamp', 'Floor lamp', 'A warm reading light for the back corner.', 20, 'corner'),
	it('book-shelf', 'Book shelf', 'A shelf for books and a tiny plant.', 18, 'shelf'),
	it('sunset-print', 'Sunset print', 'A soft sunset to hang on the wall.', 12, 'wall-art'),
	it('moon-poster', 'Moon poster', 'For dreamy evenings.', 15, 'wall-art'),
	it('wall-clock', 'Wall clock', 'Always time for a cup of tea.', 10, 'wall-small'),
	it('potted-monstera', 'Monstera', 'A happy plant in a terracotta pot.', 15, 'plant'),
	it('cactus-trio', 'Cactus trio', 'Three tiny cacti, zero watering stress.', 12, 'plant'),
	// NGO loyalty exclusives
	it('panda-beanbag', 'Panda bean bag', 'Exclusive for WWF supporters.', 40, 'seat', 'wwf', 5),
	it(
		'ocean-poster',
		'Ocean poster',
		'Exclusive for Greenpeace supporters.',
		20,
		'wall-art',
		'greenpeace',
		3
	),
	it('bird-house', 'Bird house', 'Exclusive for NABU supporters.', 15, 'wall-small', 'nabu', 3),
	it(
		'first-aid-cabinet',
		'First-aid cabinet',
		'Exclusive for MSF supporters.',
		25,
		'shelf',
		'msf',
		5
	),
	it(
		'rescue-blanket-bed',
		'Rescue blanket bed',
		'Exclusive for German Red Cross supporters.',
		60,
		'bed',
		'drk',
		10
	),
	it(
		'harvest-basket',
		'Harvest basket',
		'Exclusive for Welthungerhilfe supporters.',
		30,
		'table',
		'welthungerhilfe',
		5
	),
	it('alphabet-rug', 'Alphabet rug', 'Exclusive for UNICEF supporters.', 30, 'rug', 'unicef', 5),
	it(
		'kids-desk',
		"Kids' desk",
		'Exclusive for Save the Children supporters.',
		40,
		'table',
		'save-the-children',
		10
	),
	it(
		'family-photos',
		'Family photos',
		'Exclusive for SOS Children’s Villages supporters.',
		35,
		'wall-art',
		'sos-kinderdoerfer',
		12
	),
	it(
		'warm-lantern',
		'Warm lantern',
		'Exclusive for Amnesty supporters.',
		25,
		'corner',
		'amnesty',
		5
	),
	it('bread-basket', 'Bread basket', 'Exclusive for Tafel supporters.', 20, 'table', 'tafel', 3),
	it(
		'sleeping-cat',
		'Sleeping cat',
		'Exclusive for Tierschutzbund supporters.',
		45,
		'seat',
		'tierschutzbund',
		10
	),
	it(
		'bear-plush',
		'Bear plush',
		'Exclusive for FOUR PAWS supporters.',
		45,
		'seat',
		'vier-pfoten',
		12
	)
];

const daysAgo = (d) => raw(`((unixepoch() - ${d} * 86400) * 1000)`);
const SAMPLE = '[Sample post] ';
const news = [
	[
		'wwf',
		'Monthly support keeps rangers in the field',
		'Planned, recurring donations let us commit to multi-year protection projects instead of short campaigns. Thank you for staying with us!',
		3
	],
	[
		'wwf',
		'Why steady funding matters for forests',
		'Reforestation takes years. Monthly supporters make it possible to care for young trees long after they are planted.',
		40
	],
	[
		'greenpeace',
		'Independent thanks to you',
		'We accept no money from governments or corporations. Every monthly donation keeps our campaigns independent.',
		8
	],
	[
		'nabu',
		'Nesting season is coming',
		'Volunteers are preparing nest boxes across the country. Your support pays for material and training.',
		12
	],
	[
		'msf',
		'Ready before the emergency',
		'Recurring donations let us pre-position medical supplies so our teams can respond within hours.',
		5
	],
	[
		'msf',
		'Behind the scenes: our supply chain',
		'From vaccines to surgical kits: a look at how steady funding keeps medicines moving.',
		33
	],
	[
		'drk',
		'Thank you, monthly helpers',
		'Disaster relief depends on preparation. Your monthly support keeps equipment ready and volunteers trained.',
		15
	],
	[
		'welthungerhilfe',
		'From emergency aid to long-term harvests',
		'Monthly gifts allow us to plan school gardens and irrigation projects over several seasons.',
		20
	],
	[
		'unicef',
		'Every month counts for every child',
		'Long-term support funds education and vaccination programmes that cannot stop halfway.',
		2
	],
	[
		'save-the-children',
		'Back to school',
		'Your continued support helps children return to safe learning spaces.',
		25
	],
	[
		'sos-kinderdoerfer',
		'A family for every child',
		'Children in our villages grow up over many years. Recurring donors make that long-term care possible.',
		18
	],
	[
		'amnesty',
		'Letters that change lives',
		'Our campaigns run for months and years. Monthly members give us the staying power to keep going.',
		10
	],
	[
		'tafel',
		'Food rescue, every single day',
		'Steady donations pay for vans, fuel and cooling so rescued food reaches people quickly.',
		6
	],
	[
		'tierschutzbund',
		'Shelters need planning too',
		'Food, vets and heating: monthly support lets animal shelters plan their year.',
		14
	],
	[
		'vier-pfoten',
		'Bears settling into the sanctuary',
		'Rescued bears need lifelong care. Monthly donors make that promise possible.',
		9
	]
].map(([ngo, title, body, d]) => ({
	ngo_id: ngo,
	title: SAMPLE + title,
	body,
	created_at: daysAgo(d),
	id: raw('lower(hex(randomblob(16)))')
}));

const pw = await hashPassword(DEMO_PASSWORD);
const ngoAccounts = ngos.map((n) => ({
	id: `ngo-${n.id}`,
	email: `${n.id}@demo.charitycabin.app`,
	name: `${n.short_name} team`,
	password_hash: pw,
	role: 'ngo',
	ngo_id: n.id,
	monthly_amount: 0,
	subscription_start: null,
	time_offset_days: 0,
	tokens_collected: 0
}));
const demoDonor = {
	id: 'demo-donor',
	email: 'demo@charitycabin.app',
	name: 'Alex',
	password_hash: pw,
	role: 'donor',
	ngo_id: null,
	monthly_amount: 25,
	subscription_start: daysAgo(4 * 30 + 26),
	time_offset_days: 0,
	tokens_collected: 70
};

let sql = '-- Seed data: categories, real NGOs, shop catalog, sample posts and demo accounts.\n';
sql += `-- Demo accounts share the password "${DEMO_PASSWORD}".\n`;
sql += insert('category', categories) + '--> statement-breakpoint\n';
sql += insert('ngo', ngos) + '--> statement-breakpoint\n';
sql += insert('item', items) + '--> statement-breakpoint\n';
sql += insert('news_post', news) + '--> statement-breakpoint\n';
sql += insert('user', [...ngoAccounts, demoDonor]) + '--> statement-breakpoint\n';
sql += insert('allocation', [
	{ user_id: 'demo-donor', ngo_id: 'wwf', percent: 40 },
	{ user_id: 'demo-donor', ngo_id: 'msf', percent: 30 },
	{ user_id: 'demo-donor', ngo_id: 'unicef', percent: 20 },
	{ user_id: 'demo-donor', ngo_id: 'tafel', percent: 10 }
]);
sql += '--> statement-breakpoint\n';
sql += insert(
	'owned_item',
	[
		['armchair', 30],
		['terracotta-rug', 15],
		['floor-lamp', 20]
	].map(([item, price]) => ({ user_id: 'demo-donor', item_id: item, price_paid: price, placed: 1 }))
);
writeFileSync(process.argv[2], sql);
console.log('ok');
