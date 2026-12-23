import type { Column } from './open-data'

/* The public API's query language (/api/v1), kept apart from the route so it can be checked on its own:
   `bun app/_lib/api-query.check.ts`.

     column=value        the value, any case; one item of a list; the start of a date (2026-12 is a month)
     column.gte=value    at least, for numbers, pesos and dates
     column.lte=value    at most
     q=words             every word somewhere in the row
     sort=column         or sort=-column for the largest or newest first; rows without a value come last
     limit, offset       the page: 50 rows unless asked, 500 at most */

export type Row = Record<string, unknown>
export class QueryError extends Error {}

const MAX = 500
const isNumber = (c: Column) => c.type === 'number' || c.type === 'peso'
const isEmpty = (v: unknown) => v == null || v === ''

function whole(params: URLSearchParams, name: string, fallback: number, min: number, max: number) {
	const raw = params.get(name)
	if (raw === null) return fallback
	const n = Number(raw)
	if (!/^\d+$/.test(raw) || n < min || n > max) throw new QueryError(`${name} must be a whole number from ${min} to ${max}`)
	return n
}

/** One `column=value`, `column.gte=value` or `column.lte=value` as a test on a row. */
function filter(key: string, value: string, columns: Column[]): (row: Row) => boolean {
	const [, name, op] = /^(.*?)(?:\.(gte|lte))?$/.exec(key)!
	const column = columns.find((c) => c.name === name)
	if (!column) throw new QueryError(`Unknown parameter “${key}”. Columns: ${columns.map((c) => c.name).join(', ')}`)
	if (op && !isNumber(column) && column.type !== 'date') throw new QueryError(`${name} is ${column.type}: .gte and .lte work on numbers, pesos and dates`)

	if (isNumber(column)) {
		const bound = Number(value)
		if (!value.trim() || !Number.isFinite(bound)) throw new QueryError(`${key} must be a number`)
		return (row) => {
			if (isEmpty(row[name])) return false
			const n = Number(row[name])
			return op === 'gte' ? n >= bound : op === 'lte' ? n <= bound : n === bound
		}
	}
	if (column.type === 'date') {
		if (!/^\d{4}(-\d\d(-\d\d(T.*)?)?)?$/.test(value)) throw new QueryError(`${key} must be a date: 2026, 2026-12 or 2026-12-16`)
		return (row) => {
			if (isEmpty(row[name])) return false
			// Cut to the length asked for, so “up to 2026-12-16” takes in the whole of that day.
			const d = String(row[name]).slice(0, value.length)
			return op === 'gte' ? d >= value : op === 'lte' ? d <= value : d === value
		}
	}
	const wanted = value.trim().toLowerCase()
	if (column.type === 'list') return (row) => String(row[name] ?? '').toLowerCase().split('; ').includes(wanted)
	return (row) => String(row[name] ?? '').toLowerCase() === wanted
}

export function query(rows: Row[], columns: Column[], params: URLSearchParams) {
	const limit = whole(params, 'limit', 50, 1, MAX)
	const offset = whole(params, 'offset', 0, 0, Number.MAX_SAFE_INTEGER)

	const tests: ((row: Row) => boolean)[] = []
	for (const [key, value] of params) {
		if (key === 'limit' || key === 'offset' || key === 'sort') continue
		if (key === 'q') {
			const words = value.slice(0, 120).toLowerCase().split(/\s+/).filter(Boolean)
			tests.push((row) => {
				const text = Object.values(row).join(' ').toLowerCase()
				return words.every((w) => text.includes(w))
			})
		} else tests.push(filter(key, value, columns))
	}
	const found = tests.length ? rows.filter((row) => tests.every((t) => t(row))) : [...rows]

	const sort = params.get('sort')
	if (sort !== null) {
		const down = sort.startsWith('-')
		const column = columns.find((c) => c.name === sort.replace(/^-/, ''))
		if (!column) throw new QueryError(`Cannot sort by “${sort}”. Columns: ${columns.map((c) => c.name).join(', ')}`)
		const { name } = column
		found.sort((a, b) => {
			const [x, y] = [a[name], b[name]]
			if (isEmpty(x) || isEmpty(y)) return Number(isEmpty(x)) - Number(isEmpty(y))
			const order = isNumber(column) ? Number(x) - Number(y) : String(x) < String(y) ? -1 : String(x) > String(y) ? 1 : 0
			return down ? -order : order
		})
	}
	return { total: found.length, limit, offset, rows: found.slice(offset, offset + limit) }
}
