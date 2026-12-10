import type { Metadata } from 'next'
import { RecordPage, recordMetadata } from '../../../_components/record-page'
import { getFirstParliamentBillNumbers } from '../../../_lib/legislation-data'

export const dynamicParams = false

export function generateStaticParams() {
	return getFirstParliamentBillNumbers().map((number) => ({ number: String(number) }))
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ number: string }>
}): Promise<Metadata> {
	const { number } = await params
	return recordMetadata('first-bills', number)
}

/** One First Parliament bill, numbered from 1 again from 24 November 2026. */
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
	const { number } = await params

	return <RecordPage category='first-bills' number={number} />
}
