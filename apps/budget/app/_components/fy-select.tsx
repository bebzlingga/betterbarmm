'use client'

import { Select } from '@betterbarmm/editorial'
import { useRouter } from 'next/navigation'

/** The year a page is read for, in the estate's standard select. Each option is the address of that year, so the page stays where it is and the year can be shared. */
export function FySelect({ value, options, className = '' }: { value: string; options: [href: string, label: string][]; className?: string }) {
	const router = useRouter()
	return (
		<div className={`w-[13.5rem] shrink-0 ${className}`}>
			<Select label='Fiscal year' value={value} options={options} onChange={(href) => router.push(href, { scroll: false })} />
		</div>
	)
}
