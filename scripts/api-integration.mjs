import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const wrangler = './node_modules/wrangler/bin/wrangler.js';
const pin = 'isolated-demo-password';
const localDemoPin = 'cabin-demo';
const onePixelPng = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+c87sAAAAASUVORK5CYII=',
	'base64'
);
const asImage = () => new Blob([onePixelPng], { type: 'image/png' });

let dataDir;
let worker;
let origin;
let serverOutput = '';

async function availablePort() {
	const socket = createServer();
	await new Promise((resolve, reject) => {
		socket.once('error', reject);
		socket.listen(0, '127.0.0.1', resolve);
	});
	const { port } = socket.address();
	await new Promise((resolve) => socket.close(resolve));
	return port;
}

before(
	async () => {
		dataDir = await mkdtemp(join(tmpdir(), 'charity-cabin-integration-'));
		const port = await availablePort();
		origin = `http://127.0.0.1:${port}`;
		const env = {
			...process.env,
			CLOUDFLARE_INCLUDE_PROCESS_ENV: 'false',
			CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'true',
			WRANGLER_SEND_METRICS: 'false'
		};
		const migrate = spawnSync(
			process.execPath,
			[wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', dataDir],
			{ env, encoding: 'utf8' }
		);
		assert.equal(migrate.status, 0, migrate.stdout + migrate.stderr);
		worker = spawn(
			process.execPath,
			[
				wrangler,
				'dev',
				'.svelte-kit/cloudflare/_worker.js',
				'--ip',
				'127.0.0.1',
				'--port',
				String(port),
				'--persist-to',
				dataDir,
				'--env-file',
				'.env.example'
			],
			{ env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }
		);
		worker.stdout.on('data', (chunk) => {
			serverOutput += chunk;
		});
		worker.stderr.on('data', (chunk) => {
			serverOutput += chunk;
		});
		for (let count = 0; count < 100; count++) {
			if (worker.exitCode !== null) break;
			const health = await fetch(origin + '/api/v1/health', {
				signal: AbortSignal.timeout(500)
			}).catch(() => null);
			if (health?.ok) return;
			await delay(150);
		}
		assert.fail(`Isolated Worker did not start.\n${serverOutput}`);
	},
	{ timeout: 30000 }
);

after(async () => {
	if (worker?.pid && worker.exitCode === null) {
		try {
			process.kill(-worker.pid, 'SIGTERM');
		} catch (error) {
			if (error.code !== 'ESRCH') throw error;
		}
		await Promise.race([new Promise((resolve) => worker.once('exit', resolve)), delay(4000)]);
	}
	if (dataDir) await rm(dataDir, { recursive: true, force: true });
});

async function api(path, { token, method = 'GET', body, headers = {} } = {}) {
	const requestHeaders = new Headers(headers);
	requestHeaders.set('accept', 'application/json');
	if (!['GET', 'HEAD'].includes(method) && !requestHeaders.has('origin'))
		requestHeaders.set('origin', origin);
	if (token) requestHeaders.set('authorization', `Bearer ${token}`);
	let payload;
	if (body !== undefined && !(body instanceof FormData)) {
		requestHeaders.set('content-type', 'application/json');
		payload = typeof body === 'string' ? body : JSON.stringify(body);
	} else {
		payload = body;
	}
	const response = await fetch(origin + '/api/v1' + path, {
		method,
		headers: requestHeaders,
		body: payload,
		redirect: 'manual'
	});
	const data = await response.json().catch(() => null);
	return { response, status: response.status, data };
}

function expectStatus(result, status) {
	const diagnostic = result.data?.error?.code ?? 'unexpected response';
	assert.equal(result.status, status, diagnostic);
	if (status >= 400) assert.equal(typeof result.data?.error?.message, 'string');
	if (result.response.headers.get('cache-control')) {
		assert.equal(result.response.headers.get('cache-control'), 'no-store');
	}
	return result.data;
}

async function register(email, name = 'Integration donor') {
	return expectStatus(
		await api('/auth/register', { method: 'POST', body: { name, email, password: pin } }),
		201
	);
}

async function login(email, password = pin) {
	return expectStatus(await api('/auth/login', { method: 'POST', body: { email, password } }), 200);
}

const giving = (amount = 150) => ({
	amount,
	allocations: [
		{ ngoId: 'wwf', percent: 60 },
		{ ngoId: 'nabu', percent: 40 }
	],
	payment: 'demo'
});
const post = (title, body, addImage = false) => {
	const fields = new FormData();
	fields.set('title', title);
	fields.set('body', body);
	if (addImage) fields.set('image', asImage(), 'local.png');
	return fields;
};

test('transport, credentials, roles and bearer isolation', async () => {
	expectStatus(await api('/room'), 401);
	expectStatus(await api('/auth/register', { method: 'POST', body: '[' }), 400);
	expectStatus(await api('/auth/login', { method: 'POST' }), 415);
	expectStatus(await api('/auth/register', { method: 'POST', body: { name: true } }), 400);
	expectStatus(
		await api('/auth/register', {
			method: 'POST',
			body: { name: 'Test', email: 'bad', password: pin }
		}),
		400
	);
	const { token, user, expiresAt } = await register('Native-Auth@Example.org');
	assert.equal(user.email, 'native-auth@example.org');
	assert.equal(user.role, 'donor');
	assert.match(token, /^nat_[\w-]{32}$/);
	assert.ok(isIsoDate(expiresAt));
	assert.deepEqual(Object.keys(user).sort(), ['email', 'id', 'name', 'ngoId', 'onboarded', 'role']);
	expectStatus(
		await api('/auth/register', {
			method: 'POST',
			body: { name: 'Duplicate', email: user.email, password: pin, role: 'ngo' }
		}),
		409
	);
	expectStatus(
		await api('/auth/login', { method: 'POST', body: { email: user.email, password: 'wrong' } }),
		401
	);
	expectStatus(await api('/ngo', { token }), 403);
	expectStatus(await api('/room', { token }), 409);
	const session = expectStatus(await api('/auth/session', { token }), 200);
	assert.deepEqual(session.user, user);
	expectStatus(await api('/auth/session', { headers: { cookie: `cc_session=${token}` } }), 401);
	const webWithNative = await fetch(origin + '/onboarding', {
		headers: { cookie: `cc_session=${token}` },
		redirect: 'manual'
	});
	assert.equal(webWithNative.status, 303);
	assert.match(webWithNative.headers.get('location'), /\/login/);
	expectStatus(await api('/auth/session', { token, method: 'DELETE' }), 204);
	expectStatus(await api('/auth/session', { token }), 401);
	expectStatus(await api('/auth/session', { token, method: 'DELETE' }), 204);
	expectStatus(await api('/nonexistent'), 404);
	expectStatus(await api('/health', { method: 'PATCH' }), 405);
});

function isIsoDate(value) {
	return typeof value === 'string' && new Date(value).toISOString() === value;
}

test('room reward count changes when a supporter unlocks and buys a reward', async () => {
	const { token } = await register('room-reward@example.org');
	const plan = { ...giving(), allocations: [{ ngoId: 'wwf', percent: 100 }] };
	expectStatus(await api('/onboarding', { token, method: 'POST', body: plan }), 200);
	const room = async () => expectStatus(await api('/room', { token }), 200);
	assert.equal((await room()).unlockedRewards, 0);
	for (let month = 1; month < 5; month++) {
		expectStatus(await api('/settings/time', { token, method: 'POST', body: { days: 30 } }), 200);
	}
	assert.equal((await room()).unlockedRewards, 1);
	expectStatus(await api('/shop/hanging-plant-left/purchase', { token, method: 'POST' }), 201);
	assert.equal((await room()).unlockedRewards, 0);
});

test('fresh donor onboarding and web/native consistency, glimmers, shop, time and impact', async () => {
	const { token } = await register('flow@example.org', 'Integration traveler');
	const choices = expectStatus(await api('/onboarding', { token }), 200);
	assert.ok(choices.categories.length > 3);
	assert.equal(choices.payments.enabled, false);
	assert.equal(choices.payments.skippable, true);
	assert.ok(choices.ngos.some((ngo) => ngo.id === 'wwf'));
	for (const payload of [
		{ ...giving(), amount: 9.5 },
		{ ...giving(), amount: 1001 },
		{ ...giving(), allocations: [{ ngoId: 'unknown', percent: 100 }] },
		{
			...giving(),
			allocations: [
				{ ngoId: 'wwf', percent: 100 },
				{ ngoId: 'wwf', percent: 50 }
			]
		},
		{ ...giving(), allocations: [{ ngoId: 'wwf', percent: -1 }] },
		{ ...giving(), allocations: [{ ngoId: 'wwf', percent: 0 }] }
	])
		expectStatus(await api('/onboarding', { token, method: 'POST', body: payload }), 400);

	const onboard = await Promise.all([
		api('/onboarding', { token, method: 'POST', body: giving() }),
		api('/onboarding', { token, method: 'POST', body: giving() })
	]);
	assert.deepEqual(
		onboard.map((result) => result.status).sort(),
		[200, 409],
		'one concurrent start wins'
	);
	assert.equal(expectStatus(await api('/auth/session', { token }), 200).user.onboarded, true);
	expectStatus(await api('/payments/checkout', { token }), 200);
	const room = expectStatus(await api('/room', { token }), 200);
	assert.deepEqual(room.layers, []);
	assert.equal(room.user.signupBonus, 150);
	assert.equal(room.wallet.claimable, 155);
	const claimed = await Promise.all([
		api('/room/collect', { token, method: 'POST' }),
		api('/room/collect', { token, method: 'POST' })
	]);
	assert.deepEqual(
		claimed.map((result) => expectStatus(result, 200).collected).sort((a, b) => a - b),
		[0, 155]
	);

	const shop = expectStatus(await api('/shop', { token }), 200);
	assert.equal(shop.offers.length, 5);
	assert.ok(shop.offers.some((offer) => offer.id === 'fireplace'));
	const preview = expectStatus(await api('/shop/fireplace', { token }), 200);
	assert.equal(preview.item.id, 'fireplace');
	assert.ok(preview.item.art.box.w > 0);
	expectStatus(await api('/shop/hanging-plant-left/purchase', { token, method: 'POST' }), 409);
	expectStatus(await api('/shop/fireplace/purchase', { token, method: 'POST' }), 201);
	expectStatus(await api('/shop/fireplace/purchase', { token, method: 'POST' }), 409);
	expectStatus(await api('/room/items/fireplace/upgrade', { token, method: 'POST' }), 409);
	expectStatus(await api('/settings/time', { token, method: 'POST', body: { days: 999 } }), 400);
	expectStatus(await api('/settings/time', { token, method: 'POST', body: { days: 7 } }), 200);
	assert.equal(
		expectStatus(await api('/room/items/fireplace/upgrade', { token, method: 'POST' }), 200).level,
		2
	);
	expectStatus(await api('/room/items/fireplace/upgrade', { token, method: 'POST' }), 409);

	const impact = expectStatus(await api('/impact', { token }), 200);
	assert.equal(impact.totalCents, 15_000);
	assert.equal(impact.current[0].id, 'wwf');
	assert.ok(isIsoDate(impact.history[0].date));
	assert.equal(impact.news[0]?.authorId, undefined);
	const share = expectStatus(await api('/share', { token }), 200);
	assert.equal(share.stats.totalCents, impact.totalCents);
	assert.ok(share.layers.some((layer) => layer.id === 'fireplace'));
	expectStatus(await api('/settings', { token, method: 'PUT', body: giving(44) }), 200);

	const form = await fetch(origin + '/login', {
		method: 'POST',
		headers: { origin, accept: 'text/html' },
		body: new URLSearchParams({ email: 'flow@example.org', password: pin }),
		redirect: 'manual'
	});
	assert.equal(form.status, 303, await form.clone().text());
	const webCookie = form.headers.get('set-cookie')?.split(';')[0];
	assert.ok(webCookie?.startsWith('cc_session='));
	const webRoom = await fetch(origin + '/room', { headers: { cookie: webCookie } });
	assert.equal(webRoom.status, 200);
	assert.match(await webRoom.text(), /Integration traveler/);
	expectStatus(await api('/auth/session', { token: webCookie.split('=')[1] }), 401);
	assert.equal(expectStatus(await api('/settings', { token }), 200).monthlyAmount, 44);
});

test('simultaneous purchases cannot overspend the same wallet balance', async () => {
	const { token } = await register('wallet-race@example.org');
	expectStatus(await api('/onboarding', { token, method: 'POST', body: giving(25) }), 200);
	const beforeRoom = expectStatus(await api('/room', { token }), 200);
	const [first, second] = await Promise.all(
		['rug', 'potted-plant'].map(
			async (id) => expectStatus(await api(`/shop/${id}`, { token }), 200).item
		)
	);
	assert.ok([first, second].every((item) => item.price <= beforeRoom.wallet.spendable));
	assert.ok(first.price + second.price > beforeRoom.wallet.spendable);
	const purchases = await Promise.all([
		api(`/shop/${first.id}/purchase`, { token, method: 'POST' }),
		api(`/shop/${second.id}/purchase`, { token, method: 'POST' })
	]);
	assert.deepEqual(purchases.map((result) => result.status).sort(), [201, 409]);
	const room = expectStatus(await api('/room', { token }), 200);
	assert.equal(room.layers.length, 1);
	assert.ok(room.wallet.spendable < beforeRoom.wallet.spendable);
});

test('record player store, collection ownership, placement and stop', async () => {
	const { token } = await register('vinyl-flow@example.org');
	expectStatus(await api('/onboarding', { token, method: 'POST', body: giving(450) }), 200);
	expectStatus(await api('/record-player', { token }), 409);
	expectStatus(
		await api('/record-player/vinyls/wwf-vinyl/purchase', { token, method: 'POST' }),
		409
	);
	// Buy the desk and record player from the actual catalog.
	expectStatus(await api('/shop/table/purchase', { token, method: 'POST' }), 201);
	expectStatus(await api('/shop/record-player/purchase', { token, method: 'POST' }), 201);
	const shelf = expectStatus(await api('/record-player', { token }), 200);
	assert.ok(shelf.store.length > 0);
	assert.deepEqual(shelf.collection, []);
	const [vinyl] = shelf.store;
	expectStatus(
		await api('/record-player/playing', { token, method: 'PUT', body: { vinylId: vinyl.id } }),
		409
	);
	expectStatus(
		await api(`/record-player/vinyls/${vinyl.id}/purchase`, { token, method: 'POST' }),
		201
	);
	expectStatus(
		await api(`/record-player/vinyls/${vinyl.id}/purchase`, { token, method: 'POST' }),
		409
	);
	expectStatus(
		await api('/record-player/playing', { token, method: 'PUT', body: { vinylId: vinyl.id } }),
		200
	);
	const played = expectStatus(await api('/record-player', { token }), 200);
	assert.equal(played.onPlayer, vinyl.id);
	expectStatus(
		await api('/record-player/playing', { token, method: 'PUT', body: { vinylId: null } }),
		200
	);
	assert.equal(expectStatus(await api('/record-player', { token }), 200).onPlayer, null);
});

test('NGO authorization, post lifecycle, media and impact settings', async () => {
	const own = (await login('wwf@demo.charitycabin.app', localDemoPin)).token;
	const other = (await login('nabu@demo.charitycabin.app', localDemoPin)).token;
	expectStatus(await api('/room', { token: own }), 403);
	const report = expectStatus(await api('/ngo', { token: own }), 200);
	assert.equal(report.ngo.id, 'wwf');
	assert.ok(report.stats.posts > 0);
	assert.equal(report.buckets.at(-1).max, null);
	expectStatus(await api('/ngo/posts?limit=0', { token: own }), 400);
	const first = expectStatus(await api('/ngo/posts?limit=1', { token: own }), 200);
	assert.equal(first.posts.length, 1);
	assert.equal(first.hasMore, true);
	expectStatus(
		await api('/ngo/posts', { token: own, method: 'POST', body: post('', 'invalid') }),
		400
	);
	const { post: created } = expectStatus(
		await api('/ngo/posts', {
			token: own,
			method: 'POST',
			body: post('Local demo report', 'Fictional entry', true)
		}),
		201
	);
	const path = '/ngo/posts/' + created.id;
	assert.ok(isIsoDate(created.createdAt));
	assert.match(created.imageUrl, /^\/media\/news\/wwf\/.+\.png$/);
	const image = await fetch(origin + created.imageUrl);
	assert.equal(image.status, 200);
	assert.ok(Buffer.from(await image.arrayBuffer()).equals(onePixelPng));
	assert.equal(image.headers.get('x-content-type-options'), 'nosniff');
	expectStatus(await api(path, { token: other }), 404);
	expectStatus(
		await api(path, { token: other, method: 'PUT', body: post('Wrong owner', 'Invalid') }),
		404
	);
	expectStatus(await api(path, { token: other, method: 'DELETE' }), 404);
	const update = post('Edited update', 'Updated fictional entry');
	update.set('removeImage', 'on');
	const { post: updated } = expectStatus(
		await api(path, { token: own, method: 'PUT', body: update }),
		200
	);
	assert.equal(updated.imageUrl, null);
	assert.ok(isIsoDate(updated.updatedAt));
	assert.equal((await fetch(origin + created.imageUrl)).status, 404);
	expectStatus(await api(path, { token: own, method: 'DELETE' }), 204);
	expectStatus(await api(path, { token: own }), 404);

	expectStatus(
		await api('/ngo/impact', {
			token: own,
			method: 'PUT',
			body: { costCents: 40, one: 'meal', many: 'meals', source: 'javascript:alert(1)' }
		}),
		400
	);
	expectStatus(
		await api('/ngo/impact', {
			token: own,
			method: 'PUT',
			body: { costCents: 40, one: 'meal', many: 'meals', source: 'https://example.org/' }
		}),
		200
	);
	assert.equal(expectStatus(await api('/ngo', { token: own }), 200).ngo.impactCents, 40);
	expectStatus(
		await api('/ngo/impact', {
			token: own,
			method: 'PUT',
			body: { costCents: null, one: '', many: '', source: '' }
		}),
		200
	);
});

test('NGO reward placement validation, uploads, ownership and deactivation', async () => {
	const own = (await login('wwf@demo.charitycabin.app', localDemoPin)).token;
	const other = (await login('nabu@demo.charitycabin.app', localDemoPin)).token;
	const form = () => {
		const data = new FormData();
		for (const [key, value] of Object.entries({
			name: 'Local demo reward',
			description: 'A fictional test furnishing',
			kind: 'floor',
			active: 'on',
			price: '4',
			requiredMonths: '5',
			z: '100',
			x1: '10',
			y1: '10',
			w1: '1',
			h1: '1'
		}))
			data.set(key, value);
		return data;
	};
	expectStatus(await api('/ngo/assets', { token: own, method: 'POST', body: form() }), 400);
	const upload = form();
	upload.set('layer1', asImage(), 'sprite.png');
	upload.set('x1', '9999');
	expectStatus(await api('/ngo/assets', { token: own, method: 'POST', body: upload }), 400);
	upload.set('x1', '10');
	const { asset, catalog } = expectStatus(
		await api('/ngo/assets', { token: own, method: 'POST', body: upload }),
		201
	);
	assert.equal(asset.sprites[0].x, 10);
	assert.ok(catalog.some((item) => item.id === asset.id));
	assert.equal((await fetch(origin + asset.sprites[0].url)).status, 200);
	const path = '/ngo/assets/' + asset.id;
	expectStatus(await api(path, { token: other }), 404);
	expectStatus(await api(path, { token: other, method: 'PUT', body: form() }), 404);
	const update = form();
	update.delete('active');
	const change = expectStatus(await api(path, { token: own, method: 'PUT', body: update }), 200);
	assert.equal(change.asset.active, false);
	assert.equal(change.asset.sprites[0].url, asset.sprites[0].url);
	assert.ok(!change.catalog.some((item) => item.id === asset.id));
});

test('auth limits repeated failures per account', async () => {
	for (let attempt = 1; attempt <= 16; attempt++) {
		const result = await api('/auth/login', {
			method: 'POST',
			body: { email: 'brute-force@example.org', password: 'synthetic-guess' }
		});
		expectStatus(result, attempt < 16 ? 401 : 429);
		if (attempt === 16) assert.equal(result.response.headers.get('retry-after'), '900');
	}
});
