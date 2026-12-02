import type { CSSProperties } from 'react'

/* ============================================================
   A numbered grid that reads down its columns

   An ordered list laid out in columns is read down each column, then
   across (user decision, 2 December 2026): I, II, III, IV down the
   first column, not I, II, III along the first row. CSS grid fills
   row by row; with `grid-auto-flow: column` it fills column by
   column, but only once it is told how many rows there are, and that
   depends on how many columns the breakpoint gives. This works the
   rows out for each breakpoint as a variable, and the list names the
   variables in its own classes, so Tailwind sees them where it scans:

     <ol className='grid sm:grid-cols-2 lg:grid-cols-3 sm:grid-flow-col
                    sm:grid-rows-(--rows-sm) lg:grid-rows-(--rows-lg)'
         style={byColumns(items.length, { sm: 2, lg: 3 })}>

   Still a grid, so cards in one row stay the same height.
   ============================================================ */

type Breakpoint = 'base' | 'sm' | 'md' | 'lg' | 'xl'

/** The `--rows-<breakpoint>` variables for `count` items laid out in the given number of columns at each breakpoint. */
export function byColumns(count: number, columns: Partial<Record<Breakpoint, number>>): CSSProperties {
	const style: Record<string, string> = {}
	for (const [at, cols] of Object.entries(columns)) style[`--rows-${at}`] = `repeat(${Math.max(1, Math.ceil(count / cols))}, auto)`
	return style as CSSProperties
}
