import { explorePlaces } from '@betterbarmm/travel-data/explore'
import landmarks from '../../../../datasets/map/landmarks.json'
import places from '../../../../datasets/map/places.json'
import photos from '../../../../datasets/map/photos.json'
import type { MapPlace } from './map-view'

/** The map's places, with the travel guide's photo and summary where it has the place, and the hand-built landmarks. */
export function mapData() {
	const travel = new Map(explorePlaces.map((p) => [p.slug, p] as const))
	const list: MapPlace[] = (places as Omit<MapPlace, 'photo' | 'summary'>[]).map((p) => {
		const t = travel.get(p.slug)
		const img = t?.images[0] ?? (photos as Record<string, NonNullable<MapPlace['photo']>>)[p.slug] // the map's own, for places the guide does not list
		return {
			...p,
			summary: t?.summary ?? '',
			photo: img ? { url: img.url, author: img.author, license: img.license, page: img.page, caption: img.caption } : null,
		}
	})
	return { places: list, landmarks: landmarks.parts, trusses: landmarks.trusses }
}
