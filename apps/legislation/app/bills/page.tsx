import type { Metadata } from 'next'
import { CategoryPage } from '../_components/category-page'

export const metadata: Metadata = {
	title: 'Bills',
	description:
		'Every bill filed in the Bangsamoro Transition Authority from September 2022 to October 2026 — searchable by number, title, sector, session, and the last stage each reached.',
}

export default function BillsPage() {
	return <CategoryPage slug='bills' />
}
