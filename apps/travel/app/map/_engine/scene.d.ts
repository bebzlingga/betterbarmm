export const SOLID_AT: number
export type Solid = { at: [number, number]; sub: unknown[]; gone?: unknown[] }
export class MapScene {
	constructor(
		canvas: HTMLCanvasElement,
		o: { url: string; landmarks?: Solid[]; trusses?: { n: string; at: [number, number]; h: number; c: string }[]; onframe?: (s: MapScene) => void; fade: [number, number, number, number] },
	)
	view: { x: number; y: number; s: number; az: number }
	w: number
	h: number
	store: { elev(x: number, y: number): number }
	start(): Promise<void>
	dispose(): void
	dirty(): void
	project(x: number, y: number, z: number): [number, number]
	pick(px: number, py: number): [number, number, number]
	place(x: number, y: number, h: number, px: number, py: number, s: number, az?: number): void
	zoomAt(px: number, py: number, k: number): void
	rotate(da: number): void
	fly(x: number, y: number, s: number, az?: number, ms?: number, px?: number, py?: number): void
}
export function lift(s: number): number
