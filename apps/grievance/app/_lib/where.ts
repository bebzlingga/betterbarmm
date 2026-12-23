import { lguProvinces } from '@betterbarmm/lgu-data'
import directory from '../../../../datasets/directory/offices.json'
import logos from '../../../../datasets/directory/logos.json'

/* Where a grievance is, and who is responsible for it: the region's provinces and
   their municipalities from the LGU dataset, and its offices from the directory.
   Server-side only; the form gets the compact lists below as props. */

export type Area = { slug: string; name: string; towns: { slug: string; name: string }[] }

export const AREAS: Area[] = lguProvinces.map((p) => ({
	slug: p.slug,
	name: p.name,
	towns: p.municipalities.map((m) => ({ slug: m.slug, name: m.name })).sort((a, b) => a.name.localeCompare(b.name)),
}))

export const areaName = (slug: string | null) => AREAS.find((a) => a.slug === slug)?.name ?? null

/** An office, with its logo as the directory keeps it (served from the landing site), where it has one. */
export type Office = { slug: string; name: string; acronym: string | null; logo: string | null }

const LOGOS = (logos as { offices: Record<string, { src: string }> }).offices
const logoOf = (slug: string) => (LOGOS[slug] ? `https://betterbarmm.com${LOGOS[slug]!.src}` : null)

type DirectoryOffice = { slug: string; name: string; acronym?: string | null; kind?: string }

/** The region's ministries and offices (not the units inside the Chief Minister's office), then the local governments. */
export const OFFICES: Office[] = [
	...(directory.offices as DirectoryOffice[]).filter((o) => o.kind !== 'unit').map((o) => ({ slug: o.slug, name: o.name, acronym: o.acronym ?? null, logo: logoOf(o.slug) })),
	{ slug: 'municipal-government', name: 'The municipal or city government', acronym: null, logo: null },
	{ slug: 'provincial-government', name: 'The provincial government', acronym: null, logo: null },
	{ slug: 'barangay', name: 'The barangay', acronym: null, logo: null },
	{ slug: 'national-agency', name: 'A national agency', acronym: null, logo: null },
]

export const officeBySlug = new Map(OFFICES.map((o) => [o.slug, o]))

/** An office as a reader names it: its acronym when it has one. */
export const officeShort = (slug: string | null, name: string | null) => (slug && officeBySlug.get(slug)?.acronym) || name || 'Not named'
