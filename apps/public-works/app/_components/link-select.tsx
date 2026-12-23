'use client'

import { useRouter } from 'next/navigation'
import { Select } from './controls'

/** The estate's dropdown for a page filtered by its address: each option's value is the address of the list with it picked. */
export function LinkSelect({ label, value, options }: { label: string; value: string; options: [string, string][] }) {
	const router = useRouter()
	return <Select label={label} value={value} options={options} onChange={(href) => router.push(href, { scroll: false })} />
}
