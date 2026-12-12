import { afterEach, expect, test } from 'bun:test';
import {
	GIF_BYTES,
	WEBHOOK_TIMEOUT_MS,
	buildEmailOpenEvent,
	formatIst,
	handleEmailOpen,
	pixelHeaders,
	sanitizeId,
} from '../src/lib/email-open';

const originalFetch = globalThis.fetch;
const originalLog = console.log;
let logged: string[] = [];

function installLogCapture() {
	logged = [];
	console.log = (...args: unknown[]) => {
		logged.push(args.map((part) => String(part)).join(' '));
	};
}

afterEach(() => {
	delete process.env.OPEN_WEBHOOK_URL;
	globalThis.fetch = originalFetch;
	console.log = originalLog;
});

const HEADER_CASES: [string, string][] = [
	['content-type', 'image/gif'],
	['content-length', String(GIF_BYTES.byteLength)],
	['cache-control', 'no-store, no-cache, must-revalidate, proxy-revalidate'],
	['pragma', 'no-cache'],
	['expires', '0'],
	['x-robots-tag', 'noindex'],
];

function expectPixelHeaders(res: Response) {
	for (const [name, value] of HEADER_CASES) {
		expect(res.headers.get(name)).toBe(value);
	}
}

test('GIF89a is a 1x1 transparent pixel with an exact length', () => {
	expect(GIF_BYTES.byteLength).toBe(42);
	expect(pixelHeaders()['Content-Length']).toBe('42');
	const bytes = Buffer.from(GIF_BYTES);
	expect(bytes.subarray(0, 6).toString('ascii')).toBe('GIF89a');
	expect(bytes.readUInt16LE(6)).toBe(1);
	expect(bytes.readUInt16LE(8)).toBe(1);
	expect(bytes[19]).toBe(0x21);
	expect(bytes[20]).toBe(0xf9);
	expect(bytes[22] & 0x01).toBe(1);
	expect(bytes[bytes.length - 1]).toBe(0x3b);
	expect(bytes.toString('base64')).toBe('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7');
});

test('formatIst is UTC+05:30 with no daylight-saving shift', () => {
	const utc = new Date('2026-06-15T23:59:59.123Z');
	expect(formatIst(utc)).toBe('2026-06-16T05:29:59.123+05:30');
	expect(Date.parse(formatIst(utc))).toBe(utc.getTime());
	const winter = new Date('2026-01-01T00:00:00.000Z');
	expect(formatIst(winter)).toBe('2026-01-01T05:30:00.000+05:30');
});

test('sanitizeId keeps the allowed charset and caps at 64', () => {
	expect(sanitizeId('Campaign_01-test')).toBe('Campaign_01-test');
	expect(sanitizeId('../../etc/passwd')).toBe('etcpasswd');
	expect(sanitizeId('a b\n<c>')).toBe('abc');
	expect(sanitizeId('x'.repeat(80))).toBe('x'.repeat(64));
	expect(sanitizeId('')).toBe('');
});

test('GET accepts path .gif, path, and query id forms', async () => {
	installLogCapture();
	const cases = [
		'https://piyushtater.com/api/o/Campaign_01.gif',
		'https://piyushtater.com/api/o/Campaign_01',
		'https://piyushtater.com/api/o?id=Campaign_01',
		'https://piyushtater.com/api/o?id=Campaign_01.gif',
		'https://piyushtater.com/api/o/Campaign_01.gif?id=other',
	];
	for (const href of cases) {
		logged = [];
		const res = await handleEmailOpen(
			new Request(href, {
				headers: {
					'user-agent': 'MailClient/1.0',
					'x-real-ip': '203.0.113.9',
					'x-forwarded-for': '198.51.100.4',
					referer: 'https://mail.example/inbox',
					'x-vercel-ip-country': 'IN',
				},
			}),
		);
		expect(res.status).toBe(200);
		expectPixelHeaders(res);
		expect(new Uint8Array(await res.arrayBuffer())).toEqual(GIF_BYTES);
		expect(logged).toHaveLength(1);
		expect(logged[0].includes('\n')).toBe(false);
		const event = JSON.parse(logged[0]);
		expect(event).toMatchObject({
			event: 'email_open',
			id: 'Campaign_01',
			ua: 'MailClient/1.0',
			ip: '203.0.113.9',
			referer: 'https://mail.example/inbox',
			country: 'IN',
			proxy_hint: null,
		});
		expect(Date.parse(event.ts_ist)).toBe(Date.parse(event.ts_utc));
		expect(event.ts_utc.endsWith('Z')).toBe(true);
		expect(event.ts_ist.endsWith('+05:30')).toBe(true);
	}
});

test('id is sanitized before it is logged', async () => {
	installLogCapture();
	const res = await handleEmailOpen(
		new Request('https://piyushtater.com/api/o?id=' + encodeURIComponent('../Campaign <id>!\n{"x":1}')),
	);
	expect(res.status).toBe(200);
	const event = JSON.parse(logged[0]);
	expect(event.id).toBe('Campaignidx1');
	expect(logged[0].includes('\n')).toBe(false);
	expect(event.id.length).toBeLessThanOrEqual(64);
});

test('long ids are truncated to 64 after charset filtering', async () => {
	installLogCapture();
	const raw = `${'a'.repeat(70)}!!`;
	await handleEmailOpen(new Request(`https://piyushtater.com/api/o?id=${raw}`));
	expect(JSON.parse(logged[0]).id).toBe('a'.repeat(64));
});

test('proxy_hint flags Gmail, Yahoo, and Apple 17/8, with user-agent winning', () => {
	const now = new Date('2026-12-12T08:37:00.000Z');
	const eventFor = (ua: string, ip: string) =>
		buildEmailOpenEvent(
			new Request('https://piyushtater.com/api/o?id=n', {
				headers: { 'user-agent': ua, 'x-real-ip': ip },
			}),
			now,
		);

	expect(eventFor('Mozilla/5.0 GoogleImageProxy', '8.8.8.8').proxy_hint).toBe('GoogleImageProxy');
	expect(eventFor('yahooMailProxy/1', '1.1.1.1').proxy_hint).toBe('YahooMailProxy');
	expect(eventFor('AppleWebKit', '17.42.1.8').proxy_hint).toBe('Apple Mail Privacy Protection');
	expect(eventFor('AppleWebKit', '17.0.0.1').proxy_hint).toBe('Apple Mail Privacy Protection');
	expect(eventFor('AppleWebKit', '::ffff:17.9.9.9').proxy_hint).toBe(
		'Apple Mail Privacy Protection',
	);
	expect(eventFor('AppleWebKit', '18.0.0.1').proxy_hint).toBe(null);
	expect(eventFor('AppleWebKit', '217.1.2.3').proxy_hint).toBe(null);
	expect(eventFor('AppleWebKit', '117.0.0.1').proxy_hint).toBe(null);
	expect(eventFor('GoogleImageProxy', '17.1.2.3').proxy_hint).toBe('GoogleImageProxy');
	expect(eventFor('Mozilla/5.0', '203.0.113.4').proxy_hint).toBe(null);
});

test('user-agent newlines cannot break the log line', () => {
	const headers = new Headers();
	const req = {
		url: 'https://piyushtater.com/api/o?id=ok',
		headers: {
			get(name: string) {
				if (name === 'user-agent') return 'bad\r\n{"event":"pwned"}';
				return headers.get(name);
			},
		},
	} as Request;
	const event = buildEmailOpenEvent(req);
	const line = JSON.stringify(event);
	expect(line.includes('\n')).toBe(false);
	expect(JSON.parse(line).ua).toBe('bad  {"event":"pwned"}');
});

test('HEAD returns headers and an empty body and does not log', async () => {
	installLogCapture();
	const res = await handleEmailOpen(
		new Request('https://piyushtater.com/api/o/Campaign_01.gif', { method: 'HEAD' }),
	);
	expect(res.status).toBe(200);
	expectPixelHeaders(res);
	expect((await res.arrayBuffer()).byteLength).toBe(0);
	expect(logged).toHaveLength(0);
});

test('methods other than GET and HEAD are 405 and do not log', async () => {
	installLogCapture();
	for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
		const res = await handleEmailOpen(
			new Request('https://piyushtater.com/api/o/Campaign_01.gif', { method }),
		);
		expect(res.status).toBe(405);
		expect(res.headers.get('allow')).toBe('GET, HEAD');
		expect(await res.text()).toBe('method not allowed');
		expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
	}
	expect(logged).toHaveLength(0);
});

test('missing id still returns the pixel and logs an empty id', async () => {
	installLogCapture();
	const res = await handleEmailOpen(new Request('https://piyushtater.com/api/o'));
	expect(res.status).toBe(200);
	expect(new Uint8Array(await res.arrayBuffer())).toEqual(GIF_BYTES);
	expect(JSON.parse(logged[0]).id).toBe('');
});

test('OPEN_WEBHOOK_URL posts the same event and a failure still returns the gif', async () => {
	installLogCapture();
	const calls: { url: string; method: string; body: string; contentType: string | null }[] = [];
	process.env.OPEN_WEBHOOK_URL = 'https://hooks.example/open';
	globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
		calls.push({
			url: String(input),
			method: init?.method ?? 'GET',
			body: String(init?.body ?? ''),
			contentType: new Headers(init?.headers).get('content-type'),
		});
		return new Response('no', { status: 500 });
	}) as typeof fetch;

	const res = await handleEmailOpen(new Request('https://piyushtater.com/api/o?id=hook_1'));
	expect(res.status).toBe(200);
	expect(new Uint8Array(await res.arrayBuffer())).toEqual(GIF_BYTES);
	expect(calls).toHaveLength(1);
	expect(calls[0].url).toBe('https://hooks.example/open');
	expect(calls[0].method).toBe('POST');
	expect(calls[0].contentType).toBe('application/json');
	expect(calls[0].body).toBe(logged[0]);

	calls.length = 0;
	globalThis.fetch = (async () => {
		throw new Error('network down');
	}) as typeof fetch;
	const again = await handleEmailOpen(new Request('https://piyushtater.com/api/o?id=hook_1'));
	expect(again.status).toBe(200);
	expect(new Uint8Array(await again.arrayBuffer())).toEqual(GIF_BYTES);

	delete process.env.OPEN_WEBHOOK_URL;
	const quiet = await handleEmailOpen(new Request('https://piyushtater.com/api/o?id=hook_1'));
	expect(quiet.status).toBe(200);
	expect(calls).toHaveLength(0);
});

test('webhook is bounded by the timeout and HEAD does not call it', async () => {
	installLogCapture();
	const server = Bun.serve({
		hostname: '127.0.0.1',
		port: 0,
		fetch() {
			return new Promise(() => {});
		},
	});
	process.env.OPEN_WEBHOOK_URL = `http://127.0.0.1:${server.port}/open`;
	try {
		const start = Date.now();
		const res = await handleEmailOpen(new Request('https://piyushtater.com/api/o?id=slow'));
		const elapsed = Date.now() - start;
		expect(res.status).toBe(200);
		expect(new Uint8Array(await res.arrayBuffer())).toEqual(GIF_BYTES);
		expect(elapsed).toBeGreaterThanOrEqual(WEBHOOK_TIMEOUT_MS - 100);
		expect(elapsed).toBeLessThan(WEBHOOK_TIMEOUT_MS + 700);
		expect(logged).toHaveLength(1);

		logged = [];
		const head = await handleEmailOpen(
			new Request('https://piyushtater.com/api/o?id=slow', { method: 'HEAD' }),
		);
		expect(head.status).toBe(200);
		expect(logged).toHaveLength(0);
		expect((await head.arrayBuffer()).byteLength).toBe(0);
	} finally {
		server.stop(true);
	}
});

test('waitUntil keeps the gif from waiting on the webhook', async () => {
	installLogCapture();
	let release: (() => void) | undefined;
	const gate = new Promise<void>((resolve) => {
		release = resolve;
	});
	let posted = false;
	process.env.OPEN_WEBHOOK_URL = 'https://hooks.example/open';
	globalThis.fetch = (async () => {
		await gate;
		posted = true;
		return new Response('ok');
	}) as typeof fetch;

	let pending: Promise<unknown> | undefined;
	const start = Date.now();
	const res = await handleEmailOpen(new Request('https://piyushtater.com/api/o?id=bg'), {
		waitUntil(promise) {
			pending = promise;
		},
	});
	expect(Date.now() - start).toBeLessThan(200);
	expect(res.status).toBe(200);
	expect(posted).toBe(false);
	expect(logged).toHaveLength(1);
	release?.();
	await pending;
	expect(posted).toBe(true);
});

test('route modules match the api/chat edge convention', async () => {
	const queryRoute = await import('../api/o');
	const pathRoute = await import('../api/o/[id]');
	expect(queryRoute.config).toEqual({ runtime: 'edge' });
	expect(pathRoute.config).toEqual({ runtime: 'edge' });
	expect(queryRoute.default).toBe(handleEmailOpen);
	expect(pathRoute.default).toBe(handleEmailOpen);
});

test('a local server serves the gif for all three URL shapes', async () => {
	installLogCapture();
	const server = Bun.serve({
		hostname: '127.0.0.1',
		port: 0,
		fetch(req) {
			return handleEmailOpen(req);
		},
	});
	const base = `http://127.0.0.1:${server.port}`;
	try {
		for (const path of ['/api/o/local_id.gif', '/api/o/local_id', '/api/o?id=local_id']) {
			logged = [];
			const res = await fetch(`${base}${path}`, {
				headers: { 'user-agent': 'LocalTest' },
			});
			expect(res.status).toBe(200);
			expect(res.headers.get('content-type')).toBe('image/gif');
			expect(res.headers.get('cache-control')).toBe(
				'no-store, no-cache, must-revalidate, proxy-revalidate',
			);
			expect(Number(res.headers.get('content-length'))).toBe(GIF_BYTES.byteLength);
			const body = new Uint8Array(await res.arrayBuffer());
			expect(body.byteLength).toBe(GIF_BYTES.byteLength);
			expect(body).toEqual(GIF_BYTES);
			expect(JSON.parse(logged[0]).id).toBe('local_id');
		}

		logged = [];
		const head = await fetch(`${base}/api/o/local_id.gif`, { method: 'HEAD' });
		expect(head.status).toBe(200);
		expect(head.headers.get('content-type')).toBe('image/gif');
		expect(Number(head.headers.get('content-length'))).toBe(GIF_BYTES.byteLength);
		expect(logged).toHaveLength(0);

		const denied = await fetch(`${base}/api/o/local_id.gif`, { method: 'POST' });
		expect(denied.status).toBe(405);
	} finally {
		server.stop(true);
	}
});
