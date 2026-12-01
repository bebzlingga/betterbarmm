import { createHash } from 'node:crypto'
import { createPublicClient } from '@betterbarmm/db'
import type { NextRequest } from 'next/server'

/* The estate's own page counter. Every workspace's PageBeacon posts here (as plain
   text, so a browser sends it from a subdomain without asking first): a view as it
   opens, and how long it stayed open as it closes. The database keeps no IP: the
   visitor is a key scrambled from the day, the connection and the browser. */

const ESTATE = /(^|\.)betterbarmm\.com$/

/** The workspace a host serves: the subdomain, or `home` for the landing site. */
const workspaceOf = (host: string) => {
	if (!ESTATE.test(host)) return null
	const sub = host.replace(/\.?betterbarmm\.com$/, '').replace(/^www$/, '')
	return sub === '' ? 'home' : /^[a-z-]{2,40}$/.test(sub) ? sub : null
}

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|embedly|curl|wget|python|node-fetch|axios/i

const device = (ua: string) => (/iPad|Tablet/i.test(ua) ? 'Tablet' : /Mobi|Android/i.test(ua) ? 'Mobile' : 'Desktop')

const browser = (ua: string) =>
	/FBAN|FBAV/.test(ua) ? 'Facebook app'
	: /Instagram/.test(ua) ? 'Instagram app'
	: /Edg\//.test(ua) ? 'Edge'
	: /OPR\/|Opera/.test(ua) ? 'Opera'
	: /SamsungBrowser/.test(ua) ? 'Samsung Internet'
	: /Chrome\/|CriOS/.test(ua) ? 'Chrome'
	: /Firefox\/|FxiOS/.test(ua) ? 'Firefox'
	: /Safari\//.test(ua) ? 'Safari'
	: 'Other'

const system = (ua: string) =>
	/Windows/.test(ua) ? 'Windows'
	: /iPhone|iPad|iPod/.test(ua) ? 'iOS'
	: /Android/.test(ua) ? 'Android'
	: /CrOS/.test(ua) ? 'ChromeOS'
	: /Mac OS X/.test(ua) ? 'macOS'
	: /Linux/.test(ua) ? 'Linux'
	: 'Other'

const host = (url: unknown) => {
	try {
		return typeof url === 'string' && url ? new URL(url).hostname.toLowerCase() : ''
	} catch {
		return ''
	}
}

const header = (request: NextRequest, name: string) => {
	const value = request.headers.get(name) ?? ''
	try {
		return decodeURIComponent(value)
	} catch {
		return value
	}
}

const done = () => new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*' } })

export async function POST(request: NextRequest) {
	const db = createPublicClient()
	const ua = request.headers.get('user-agent') ?? ''
	if (!db || BOT.test(ua)) return done()

	let body: Record<string, unknown>
	try {
		body = JSON.parse(await request.text())
	} catch {
		return done()
	}
	if (typeof body.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(body.id)) return done()

	if (body.t === 'leave') {
		await db.rpc('analytics_leave', { p_id: body.id, p_seconds: Math.round(Number(body.s) || 0) })
		return done()
	}

	const workspace = workspaceOf(String(body.host ?? ''))
	if (!workspace || typeof body.path !== 'string') return done()

	const refHost = host(body.ref)
	const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
	const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim()
	const visitor = createHash('sha256').update(`${process.env.ANALYTICS_SALT ?? 'betterbarmm'}|${day}|${ip}|${ua}`).digest('hex').slice(0, 16)

	await db.rpc('analytics_hit', {
		p: {
			id: body.id,
			workspace,
			path: body.path.split(/[?#]/)[0],
			title: typeof body.title === 'string' ? body.title.replace(/\s*[·|–—]\s*BetterBARMM.*$/, '') : '',
			ref_host: refHost,
			ref_workspace: (refHost && workspaceOf(refHost)) || '',
			visitor,
			country: header(request, 'x-vercel-ip-country'),
			region: header(request, 'x-vercel-ip-country-region'),
			city: header(request, 'x-vercel-ip-city'),
			device: device(ua),
			browser: browser(ua),
			os: system(ua),
			lang: typeof body.lang === 'string' ? body.lang : '',
			screen: Number(body.screen) || null,
		},
	})
	return done()
}
