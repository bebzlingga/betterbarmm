'use client'

import { useEffect, useState } from 'react'
import { SectionTitle } from './page-figures'

export type BudgetTab = {
	id: string
	label: string
	/** Printed small beside the label — a count, usually. */
	badge?: string | number
	panel: React.ReactNode
}

/**
 * Two readings of the same seven years, one at a time.
 *
 * The sectors and the offices are the same money cut two ways, and set one
 * under the other they were two long tables a reader scrolled past rather than
 * chose between. As tabs they are a question — which cut do you want — and the
 * page stops being a document to scroll and starts being one to use.
 *
 * Every panel stays in the DOM, hidden with the `hidden` attribute rather than
 * unmounted. That costs a little markup and buys three things: the whole table
 * is in the page for anything reading it without scripts, in-page find works
 * across both cuts, and switching is instant because a fifty-five row table is
 * not rebuilt from scratch each time.
 *
 * The tabs sit in the section's own heading, at its right, as the national budget's colour labels do.
 *
 * The active tab is mirrored into the URL hash, so a link to one cut survives
 * being shared and a reader arriving on `#offices` lands on it.
 */
export function BudgetTabs({ tabs, title, lead }: { tabs: BudgetTab[]; title: string; lead?: string }) {
	const [active, setActive] = useState(tabs[0]?.id)

	useEffect(() => {
		const fromHash = () => {
			const id = window.location.hash.replace(/^#/, '')
			if (id && tabs.some((tab) => tab.id === id)) setActive(id)
		}
		fromHash()
		window.addEventListener('hashchange', fromHash)
		return () => window.removeEventListener('hashchange', fromHash)
	}, [tabs])

	const select = (id: string) => {
		setActive(id)
		// `replaceState` rather than assigning to `location.hash`, which would also scroll the page to the panel.
		window.history.replaceState(null, '', `#${id}`)
	}

	return (
		<div>
			<SectionTitle title={title} lead={lead}>
				<div role='tablist' aria-label={title} className='seg shrink-0'>
					{tabs.map((tab) => (
						<button
							key={tab.id}
							type='button'
							role='tab'
							id={`tab-${tab.id}`}
							aria-selected={active === tab.id}
							aria-controls={`panel-${tab.id}`}
							onClick={() => select(tab.id)}
							className='seg-tab'
						>
							{tab.label}
							{tab.badge != null ? <span className='seg-count'>{tab.badge}</span> : null}
						</button>
					))}
				</div>
			</SectionTitle>

			{tabs.map((tab) => (
				<div
					key={tab.id}
					role='tabpanel'
					id={`panel-${tab.id}`}
					aria-labelledby={`tab-${tab.id}`}
					hidden={active !== tab.id}
					className='pt-8'
				>
					{tab.panel}
				</div>
			))}
		</div>
	)
}
