/**
 * Email open-tracking pixel. Vercel routes `api/o.ts` and `api/o/[id].ts`
 * (see those files) call this handler. GET logs one JSON line and returns a
 * 1×1 transparent GIF. HEAD returns the same headers and does not log, so
 * link scanners are not counted as opens. `OPEN_WEBHOOK_URL` is optional and
 * unset by default; when set, the same event is POSTed and errors are ignored.
 */

export const WEBHOOK_TIMEOUT_MS = 800;

/** Canonical 1×1 transparent GIF89a (42 bytes). */
export const GIF_BYTES = new Uint8Array([
	0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00, 0x00, 0x00, 0x00,
	0xff, 0xff, 0xff, 0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00, 0x00, 0x2c, 0x00, 0x00, 0x00, 0x00,
	0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x01, 0x44, 0x00, 0x3b,
]);

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export type EmailOpenEvent = {
	event: 'email_open';
	id: string;
	ts_utc: string;
	ts_ist: string;
	ua: string;
	ip: string;
	referer: string;
	country: string;
	proxy_hint: 'GoogleImageProxy' | 'YahooMailProxy' | 'Apple Mail Privacy Protection' | null;
};

export type EdgeContext = {
	waitUntil?: (promise: Promise<unknown>) => void;
};

export function pixelHeaders(): Record<string, string> {
	return {
		'Content-Type': 'image/gif',
		'Content-Length': String(GIF_BYTES.byteLength),
		'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
		Pragma: 'no-cache',
		Expires: '0',
		'X-Robots-Tag': 'noindex',
	};
}

/** IST is UTC+05:30 year-round (no daylight saving). */
export function formatIst(date: Date): string {
	return new Date(date.getTime() + IST_OFFSET_MS).toISOString().replace(/Z$/, '+05:30');
}

export function sanitizeId(raw: string): string {
	return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function stripGifSuffix(value: string): string {
	return value.replace(/\.gif$/i, '');
}

/** Path id wins when present; otherwise `?id=`. A trailing `.gif` is not part of the id. */
export function extractRawId(url: URL): string {
	const path = url.pathname.replace(/\/+$/, '') || '/';
	if (path.startsWith('/api/o/')) {
		const segment = path.slice('/api/o/'.length).split('/')[0] ?? '';
		const stripped = stripGifSuffix(segment);
		if (stripped) return stripped;
	}
	return stripGifSuffix(url.searchParams.get('id') ?? '');
}

export function clientIp(headers: Headers): string {
	const real = headers.get('x-real-ip')?.trim();
	if (real) return real;
	for (const name of ['x-vercel-forwarded-for', 'x-forwarded-for']) {
		const first = headers.get(name)?.split(',')[0]?.trim();
		if (first) return first;
	}
	return '';
}

/** Apple Mail Privacy Protection fetches images from 17.0.0.0/8. */
export function isApplePrivacyIp(ip: string): boolean {
	const host = ip.trim().replace(/^::ffff:/i, '');
	const v4 = host.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?$/)?.[1];
	if (!v4) return false;
	const octets = v4.split('.').map((part) => Number(part));
	if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
	return octets[0] === 17;
}

export function proxyHint(ua: string, ip: string): EmailOpenEvent['proxy_hint'] {
	const agent = ua.toLowerCase();
	if (agent.includes('googleimageproxy')) return 'GoogleImageProxy';
	if (agent.includes('yahoomailproxy')) return 'YahooMailProxy';
	if (isApplePrivacyIp(ip)) return 'Apple Mail Privacy Protection';
	return null;
}

function oneLine(value: string, max: number): string {
	return value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

export function buildEmailOpenEvent(req: Request, now = new Date()): EmailOpenEvent {
	const url = new URL(req.url);
	const uaRaw = req.headers.get('user-agent') ?? '';
	const ipRaw = clientIp(req.headers);
	const refererRaw = req.headers.get('referer') ?? req.headers.get('referrer') ?? '';
	const countryRaw = req.headers.get('x-vercel-ip-country') ?? '';
	return {
		event: 'email_open',
		id: sanitizeId(extractRawId(url)),
		ts_utc: now.toISOString(),
		ts_ist: formatIst(now),
		ua: oneLine(uaRaw, 512),
		ip: oneLine(ipRaw, 128),
		referer: oneLine(refererRaw, 512),
		country: oneLine(countryRaw, 8),
		proxy_hint: proxyHint(uaRaw, ipRaw),
	};
}

export async function postOpenWebhook(event: EmailOpenEvent): Promise<void> {
	const url = process.env.OPEN_WEBHOOK_URL?.trim();
	if (!url) return;
	try {
		await fetch(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(event),
			signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
		});
	} catch {
		// Persistence must never fail the pixel response.
	}
}

export async function handleEmailOpen(req: Request, ctx?: EdgeContext): Promise<Response> {
	const method = req.method.toUpperCase();
	if (method !== 'GET' && method !== 'HEAD') {
		return new Response('method not allowed', {
			status: 405,
			headers: {
				Allow: 'GET, HEAD',
				'Cache-Control': 'no-store',
				'Content-Type': 'text/plain; charset=utf-8',
			},
		});
	}

	const headers = pixelHeaders();
	if (method === 'HEAD') return new Response(null, { status: 200, headers });

	const event = buildEmailOpenEvent(req);
	console.log(JSON.stringify(event));
	const pending = postOpenWebhook(event);
	if (ctx?.waitUntil) ctx.waitUntil(pending);
	else await pending;

	return new Response(GIF_BYTES.slice(), { status: 200, headers });
}
