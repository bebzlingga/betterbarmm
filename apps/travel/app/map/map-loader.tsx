'use client'

import { XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { SHAPE, SHAPE_PINS, SHAPE_VIEW } from './loader-shape'

/* ============================================================
   The map's opening (user decision: a cooler start than "Loading the map…")

   The region drawn in line, province by province, every municipality's
   border from the map's own outlines; the land fills with the map's
   green, the main towns' pins drop, and a line under it names what the
   map is building. It lifts away once the first ground is in.

   One clock for every copy on the page: the dialog shows it while the
   data loads and the map shows it while its tiles arrive, so the
   drawing carries on across the handover instead of starting again.
   Small and paint-only (stroke, opacity, a dot's scale), so it costs a
   phone nothing (see the Safari memory note).
   ============================================================ */

const STEPS = ['Drawing the coastline', 'Laying the terrain', 'Raising the buildings', 'Planting the trees', 'Placing the pins']
/** Long enough for the drawing to land, so a quick load does not flash it. */
const MIN = 2700

let t0 = 0

const CSS = `
.ml-draw{fill:#d3dfb4;fill-opacity:0;stroke:#33402f;stroke-width:1.7;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;
  animation:ml-draw 1.5s cubic-bezier(.55,0,.25,1) forwards,ml-fill .8s ease forwards;
  animation-delay:calc(var(--t) + var(--i) * 140ms),calc(var(--t) + 1.05s + var(--i) * 140ms)}
@keyframes ml-draw{to{stroke-dashoffset:0}}
@keyframes ml-fill{to{fill-opacity:1}}
.ml-pin{opacity:0;animation:ml-in .35s ease forwards;animation-delay:calc(var(--t) + 1.5s + var(--i) * 160ms)}
.ml-dot{transform-box:fill-box;transform-origin:50% 100%;scale:0;animation:ml-drop .45s cubic-bezier(.3,1.6,.5,1) forwards;animation-delay:inherit}
.ml-ring{transform-box:fill-box;transform-origin:center;opacity:0;animation:ml-ring 1.8s ease-out infinite;animation-delay:calc(var(--t) + 1.9s + var(--i) * 160ms)}
@keyframes ml-in{to{opacity:1}}
@keyframes ml-drop{to{scale:1}}
@keyframes ml-ring{0%{opacity:.55;scale:1}100%{opacity:0;scale:3.2}}
.ml-bar{animation:ml-bar 1.3s cubic-bezier(.6,0,.4,1) infinite}
@keyframes ml-bar{0%{translate:-100% 0}100%{translate:250% 0}}
.ml-step{animation:ml-in .4s ease forwards;opacity:0}
@media (max-width:640px){.ml-lab{display:none}}
@media (prefers-reduced-motion:reduce){.ml *{animation:none!important}.ml-draw{stroke-dashoffset:0;fill-opacity:1}.ml-pin,.ml-step{opacity:1}.ml-dot{scale:1}}
`

/** `done`: the map is up; it fades out once the drawing has had its moment. `onClose`: a way out while it loads. */
export function MapLoader({ done = false, note, onClose }: { done?: boolean; note?: React.ReactNode; onClose?: () => void }) {
	const root = useRef<HTMLDivElement>(null)
	const [gone, setGone] = useState(false)
	const [step, setStep] = useState(0)

	// carry on the shared clock: a copy that mounts late starts its animations part-way through
	useEffect(() => {
		if (!t0) t0 = performance.now()
		root.current?.style.setProperty('--t', `${-(performance.now() - t0)}ms`)
		const tick = () => setStep(Math.min(STEPS.length - 1, Math.floor((performance.now() - t0) / 600)))
		tick()
		const id = window.setInterval(tick, 250)
		return () => clearInterval(id)
	}, [])

	useEffect(() => {
		if (!done) return
		const id = window.setTimeout(() => {
			setGone(true)
			t0 = 0 // the next opening draws from the start
		}, Math.max(0, t0 + MIN - performance.now()))
		return () => clearTimeout(id)
	}, [done])

	return (
		<div
			ref={root}
			role='status'
			aria-live='polite'
			aria-hidden={gone || undefined}
			style={{ '--t': '0ms' } as React.CSSProperties}
			className={`ml absolute inset-0 z-[60] grid place-items-center bg-[#f9f9f6] transition-[opacity,visibility] duration-700 ${gone ? 'invisible opacity-0' : ''}`}
		>
			<style>{CSS}</style>
			{onClose ? (
				<button type='button' onClick={onClose} aria-label='Close map' className='absolute right-4 top-4 grid size-10 cursor-pointer place-items-center rounded-full bg-[#15171a] text-white shadow-[0_6px_24px_-14px_rgba(0,0,0,.35)] transition hover:bg-[#2c2f34] sm:right-6 sm:top-6'>
					<XIcon size={16} weight='bold' />
				</button>
			) : null}
			<div className='flex w-[min(92vw,62rem)] flex-col items-center'>
				<svg viewBox={`0 0 ${SHAPE_VIEW[0]} ${SHAPE_VIEW[1]}`} className='w-full overflow-visible' aria-hidden='true'>
					<defs>
						<pattern id='ml-dots' width={16} height={16} patternUnits='userSpaceOnUse'>
							<circle cx={8} cy={8} r={1.1} fill='#15171a' fillOpacity={0.09} />
						</pattern>
					</defs>
					<rect x={-40} y={-40} width={SHAPE_VIEW[0] + 80} height={SHAPE_VIEW[1] + 80} fill='url(#ml-dots)' />
					{SHAPE.map(([prov, d], i) => (
						<path key={prov} d={d} pathLength={1} className='ml-draw' style={{ '--i': i } as React.CSSProperties} />
					))}
					{SHAPE_PINS.map(([name, x, y], i) => (
						<g key={name} className='ml-pin' style={{ '--i': i } as React.CSSProperties}>
							<circle cx={x} cy={y} r={6} className='ml-ring' fill='none' stroke='#e84c3d' strokeWidth={2} />
							<circle cx={x} cy={y} r={6.5} className='ml-dot' fill='#e84c3d' stroke='#fff' strokeWidth={2.5} />
							<text x={x + 12} y={y + 5} className='ml-lab' fontSize={15} fontWeight={700} fill='#15171a' paintOrder='stroke' stroke='#f9f9f6' strokeWidth={4}>
								{name}
							</text>
						</g>
					))}
				</svg>
				<p className='mt-8 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-[#b0322a]'>BetterBARMM</p>
				<p className='mt-1.5 text-center text-[1.375rem] font-extrabold tracking-[-0.02em] text-[#15171a] sm:text-[1.625rem]'>The map of the Bangsamoro</p>
				{note ? (
					<p className='mt-3 text-center text-[0.875rem] text-[#5a5f66]'>{note}</p>
				) : (
					<>
						<p key={step} className='ml-step mt-3 text-[0.875rem] text-[#5a5f66]'>
							{STEPS[step]}…
						</p>
						<span aria-hidden='true' className='mt-4 block h-[3px] w-40 overflow-hidden rounded-full bg-[#e6e6e0]'>
							<span className='ml-bar block h-full w-2/5 rounded-full bg-[#e84c3d]' />
						</span>
					</>
				)}
			</div>
		</div>
	)
}
