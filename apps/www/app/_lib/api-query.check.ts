/* `bun app/_lib/api-query.check.ts` — the public API's filters, against rows small enough to read. */
import assert from 'node:assert/strict'
import { query, QueryError } from './api-query'

const columns = [
	{ name: 'name', type: 'text' },
	{ name: 'budget', type: 'peso' },
	{ name: 'posted', type: 'date' },
	{ name: 'authors', type: 'list' },
].map((c) => ({ ...c, description: '' }))
const rows = [
	{ name: 'Road', budget: 900, posted: '2026-12-16T14:29:00', authors: 'A. Cruz; B. Ali' },
	{ name: 'Bridge', budget: 1000, posted: '2026-12-17', authors: null },
	{ name: 'road repair', budget: null, posted: null, authors: 'B. Ali' },
]
const names = (q: string) => query(rows, columns, new URLSearchParams(q)).rows.map((r) => r.name)

assert.deepEqual(names('name=ROAD'), ['Road'])
assert.deepEqual(names('q=road ali'), ['Road', 'road repair'])
assert.deepEqual(names('authors=b. ali'), ['Road', 'road repair'])
assert.deepEqual(names('budget.gte=901'), ['Bridge'])
assert.deepEqual(names('budget.lte=900'), ['Road'], 'a missing amount is not 0')
assert.deepEqual(names('posted.lte=2026-12-16'), ['Road'], 'the whole of the last day')
assert.deepEqual(names('posted=2026-12'), ['Road', 'Bridge'])
assert.deepEqual(names('sort=budget'), ['Road', 'Bridge', 'road repair'])
assert.deepEqual(names('sort=-budget'), ['Bridge', 'Road', 'road repair'], 'numbers as numbers, empties last')
assert.deepEqual(names('limit=1&offset=1'), ['Bridge'])
assert.equal(query(rows, columns, new URLSearchParams('limit=1')).total, 3)
assert.equal(rows[0].name, 'Road', 'the shared rows are not reordered')
for (const bad of ['nope=1', 'limit=0', 'limit=501', 'limit=x', 'offset=-1', 'budget=x', 'budget.gte=', 'name.gte=a', 'posted=soon', 'sort=nope'])
	assert.throws(() => names(bad), QueryError, bad)
console.log('api-query: ok')
