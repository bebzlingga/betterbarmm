import { createHash, randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'

/* One vote a browser (user decision), with no account: a random key in an httpOnly
   cookie, and only its hash ever leaves this server. Clearing cookies is a new
   browser; that is the ceiling of voting without signing in. */

const COOKIE = 'bb-voter'
const hash = (key: string) => createHash('sha256').update(`grievance:${key}`).digest('hex')

/** This browser's voter hash, or null if it has never voted. */
export async function voterHash(): Promise<string | null> {
	const key = (await cookies()).get(COOKIE)?.value
	return key ? hash(key) : null
}

/** This browser's voter hash, giving it a key first if it has none. Only in a server action. */
export async function ensureVoter(): Promise<string> {
	const jar = await cookies()
	let key = jar.get(COOKIE)?.value
	if (!key) {
		key = randomUUID()
		jar.set(COOKIE, key, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 400, path: '/' })
	}
	return hash(key)
}
