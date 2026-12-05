import type { Metadata } from 'next'
import { MapView } from '../map-view'
import { mapData } from '../map-data'

export const metadata: Metadata = {
	title: 'The map of the Bangsamoro',
	alternates: { canonical: '/map' },
	robots: { index: false },
}

/** The map alone, for the full-screen dialog on betterbarmm.com (#bangsamoro-map): no bars, no footer, no dock.
 * Links open in the page around it, not inside the frame. */
export default function MapEmbed() {
	return (
		<>
			<base target='_top' />
			<div className='h-dvh'>
				<MapView {...mapData()} embed />
			</div>
		</>
	)
}
