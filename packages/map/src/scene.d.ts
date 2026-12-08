export const SOLID_AT: number
export type Solid = { at: [number, number]; sub: unknown[]; gone?: unknown[] }
export class MapScene {
	constructor(
		canvas: HTMLCanvasElement,
		o: {
			url: string
			landmarks?: Solid[]
			trusses?: { n: string; at: [number, number]; h: number; c: string }[]
			onframe?: (s: MapScene) => void
			fade: [number, number, number, number]
			/** Painted over every piece of ground: (x, y) its south-west corner in metres, `size` metres across, `px` pixels across. */
			overlay?: (g: CanvasRenderingContext2D, x: number, y: number, size: number, px: number) => void
		},
	)
	view: { x: number; y: number; s: number; az: number }
	w: number
	h: number
	store: { elev(x: number, y: number): number }
	start(): Promise<void>
	/** Nothing waiting to load or build, and some ground drawn. */
	readonly idle: boolean
	/** A flight under way, if any; set to null to stop it where it is. */
	anim: unknown
	dispose(): void
	dirty(): void
	repaint(): void
	project(x: number, y: number, z: number): [number, number]
	pick(px: number, py: number): [number, number, number]
	place(x: number, y: number, h: number, px: number, py: number, s: number, az?: number): void
	zoomAt(px: number, py: number, k: number): void
	rotate(da: number): void
	fly(x: number, y: number, s: number, az?: number, ms?: number, px?: number, py?: number): void
}
export function lift(s: number): number
/** Drag, zoom, turn and keys on the map's canvas; a press that does not move is a tap. Returns the cleanup. */
export function controls(cv: HTMLCanvasElement, get: () => MapScene | null, o?: { onTap?: (x: number, y: number) => void; onHover?: (x: number, y: number) => void; dblZoom?: boolean }): () => void
