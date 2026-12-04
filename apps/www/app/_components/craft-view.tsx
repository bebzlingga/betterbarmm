import { ArrowUpRightIcon, EnvelopeSimpleIcon, ImagesIcon, MapPinIcon, SealCheckIcon } from '@phosphor-icons/react/ssr'
import Link from 'next/link'
import { toneVars } from '../_lib/craft-tone'
import { cropStyle } from '../_lib/commons'
import { GROUP, PROVINCE, commonsThumb, related, type Craft } from '../_lib/crafts'
import { craftTowns, festivalsFor, placesFor } from '../_lib/craft-places'
import { CraftCard } from './craft-card'
import { CraftSpecs } from './craft-specs'
import { CraftStage } from './craft-stage'
import { monthYear } from './directory-bits'

/* One craft, in the full-screen dialog over the catalogue: the showroom
   card filling the screen, then how it is made and where to see it. The palette is its own,
   the same in light and dark: warm brown and cream. */

// Important: the shared base styles set the body face on p, li and dd outside any layer.
/** The display face, as the rest of the site (user decision: crafts in the travel look; the book serif is retired). */
const serif = 'font-[family-name:var(--font-display)]! tracking-[-0.02em]'
const label = 'font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em]'
/** A link as its reader would name it: a book by its title (and Pusaka by its page), anything else by its site. */
const sourceLabel = (s: string) => {
	const page = s.match(/BARMM-CTB.*#page=(\d+)/)?.[1]
	if (page) return `Pusaka (BCPCH), p. ${page}`
	// The National Library's scan of the CCP Encyclopedia of Philippine Art.
	if (s.includes('NLP00VM052mcd')) return 'CCP Encyclopedia of Philippine Art (1994)'
	return new URL(s).hostname.replace(/^www\./, '')
}
const source = 'inline-flex items-center gap-0.5 text-[0.71875rem] text-[var(--ink-3)] hover:text-[var(--accent)]'
const BUY_KIND = { fair: 'Fair', centre: 'Centre', shop: 'Shop', otop: 'One Town, One Product', cooperative: 'Cooperative', online: 'Online' }
const peso = (n: number) => `₱${n.toLocaleString('en-PH', { maximumFractionDigits: 0 })}`
/** A short email to the site about this craft, its subject and a skeleton filled in. */
const mailto = (c: Craft) =>
	`mailto:support@betterbarmm.com?subject=${encodeURIComponent(`Crafts: ${c.name}`)}&body=${encodeURIComponent(
		`About ${c.name} (betterbarmm.com/crafts/${c.slug})\n\nWhat to add or correct (a maker, a place to buy it, a price, a photo you took):\n\nThe source (a link, a document, or how you know):\n`,
	)}`

export function CraftView({ c }: { c: Craft }) {
	const others = related(c, 4)
	const towns = craftTowns(c)
	const fests = festivalsFor(c)
	const places = placesFor(c)
	const prices = [...(c.prices ?? [])].sort((a, b) => b.as_of.localeCompare(a.as_of))
	const next = others[0]!
	const made = [c.towns.join(', '), PROVINCE[c.province]].filter(Boolean).join(', ')
	const specs = (
		[
			['Made in', made],
			['Materials', c.materials],
			['Worn or used', c.uses],
		] as const
	).filter(([, v]) => v)

	return (
		<>
		{/* The card takes its colours from the photo on show; the stage repaints them when another is picked. */}
			<section data-craft-tone style={toneVars(c.images[0]?.tone)} className='craft-tone flex min-h-dvh items-center bg-[linear-gradient(90deg,var(--tone-out-l)_0_63%,var(--tone-out-r)_63%_100%)] px-4 py-16 sm:px-6 lg:py-14'>
			<div className='relative mx-auto flex w-full max-w-[84rem] flex-col overflow-hidden rounded-[10px] shadow-[0_40px_80px_-30px_rgba(30,12,5,0.7)] lg:grid lg:min-h-[calc(100dvh-7rem)] lg:grid-cols-[63fr_37fr]'>
				<div className='flex flex-col bg-[radial-gradient(ellipse_at_70%_15%,var(--tone-glow),var(--tone-panel)_55%,var(--tone-edge))] p-7 text-[#f4e8dc] sm:p-12'>
					<p className={`${serif} flex flex-wrap items-center gap-x-3 text-[1.625rem] font-bold sm:text-[2rem]`}>
						<Link href='/crafts' replace className='hover:text-white'>
							Crafts of the Bangsamoro
						</Link>
						<span className='text-[#d9bba6]'>·</span>
						<span className='text-[#d9bba6]'>{GROUP[c.group]}</span>
					</p>

					<div className='my-auto max-w-[34rem] py-10 lg:pt-0 lg:pb-32'>
						<p className={`${label} text-[#e7c9a9]`}>
							{c.people} · {PROVINCE[c.province]}
						</p>
						{/* A short name is set large; a long one steps down so it keeps to two or three lines. */}
						<h1 className={`${serif} mt-3 font-bold leading-[1.05] ${c.name.length > 18 ? 'text-[2.25rem] sm:text-[2.75rem] lg:text-[3.25rem]' : 'text-[2.75rem] sm:text-[3.75rem] lg:text-[4.5rem]'}`}>{c.name}</h1>
						<p className={`${serif} mt-1 text-[1.0625rem] italic text-[#e7c9a9]`}>{c.local_name}</p>
						{c.heritage?.length ? (
							<ul className='mt-4 flex flex-wrap gap-2'>
								{c.heritage.map((h) => (
									<li key={h.status}>
										<a href={h.source} target='_blank' rel='noreferrer' title={h.note} className='inline-flex items-center gap-1.5 rounded-full border border-[#e7c9a9]/50 px-3 py-1 text-[0.75rem] font-semibold text-[#f4e8dc] hover:border-[#f4e8dc]'>
											<SealCheckIcon size={14} weight='fill' aria-hidden='true' /> {h.status} · {h.body}
										</a>
									</li>
								))}
							</ul>
						) : null}
						<p className={`${serif} mt-5 text-[1rem] leading-[1.6] text-[#ecdccd]`}>{c.summary}</p>
						{/* The newest price here; every price, dated, sits below with where to buy. */}
						{prices[0] ? (
							<p className='mt-4 text-[0.8125rem] text-[#e7c9a9]'>
								{prices[0].text}{' '}
								<a href={prices[0].source} target='_blank' rel='noreferrer' className='underline underline-offset-2 hover:text-white'>
									as of {monthYear(prices[0].as_of)}
								</a>
								{prices.length > 1 ? <span className='text-[#d9bba6]'> · {prices.length - 1} more below</span> : null}
							</p>
						) : null}
					</div>

					<CraftSpecs specs={specs} labelClass={serif} />
				</div>

				<div className='flex flex-col bg-[var(--tone-paper)] p-6 sm:p-10'>
					<CraftStage
						key={c.slug}
						name={c.name}
						// The three-dimensional studies are off for now; c.model turns them back on.
						model={null}
						images={c.images}
						className='h-[26rem] lg:absolute lg:top-20 lg:right-10 lg:bottom-48 lg:left-[49%] lg:h-auto'
					/>
					<Link href={`/crafts/${next.slug}`} replace className='group mt-8 block lg:mt-auto'>
						<p className={`${serif} text-[0.875rem] text-[#7d614f]`}>More like it</p>
						<span className='mt-2 flex items-center gap-4 rounded-2xl bg-white p-3 shadow-[0_14px_30px_-22px_rgba(0,0,0,0.5)]'>
							{next.images[0] ? (
								<span className='relative size-16 shrink-0 overflow-hidden rounded-xl'>
									{/* eslint-disable-next-line @next/next/no-img-element */}
									<img src={commonsThumb(next.images[0].url, 250)} alt='' loading='lazy' style={cropStyle(next.images[0], 1) ?? undefined} className='size-full object-cover' />
								</span>
							) : (
								<span className='grid size-16 shrink-0 place-items-center rounded-xl bg-[#efe6dc] text-[#a8907f]'>
									<ImagesIcon size={22} weight='duotone' aria-hidden='true' />
								</span>
							)}
							<span className='min-w-0'>
								<span className={`${serif} block text-[0.9375rem] font-bold leading-snug text-[#191713] group-hover:text-[#7b4a35]`}>{next.name}</span>
								<span className='block truncate text-[0.75rem] text-[#7d614f]'>
									{next.people} · {PROVINCE[next.province]}
								</span>
							</span>
						</span>
					</Link>
				</div>
			</div>
		</section>

		<section className='mx-auto grid max-w-[84rem] gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:gap-x-24 lg:py-20'>
			<div>
				{c.how_made ? (
					<>
						<h2 className={`${serif} text-[1.625rem] font-bold`}>How it is made</h2>
						<p className={`${serif} mt-3 max-w-2xl text-[1.0625rem] leading-[1.7] text-[var(--ink-2)]`}>{c.how_made}</p>
					</>
				) : null}
				{c.motifs?.length ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Motifs</h3>
						<ul className='mt-3 space-y-2 text-[0.90625rem] leading-[1.6] text-[var(--ink-2)]'>
							{c.motifs.map((m) => (
								<li key={m.name} className='border-l-2 border-[#c89b4a] pl-3'>
									<span className='font-semibold italic text-[var(--ink)]'>{m.name}</span>
									{m.meaning ? `, ${m.meaning}` : null}
								</li>
							))}
						</ul>
					</>
				) : null}
				{c.makers.length ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Makers</h3>
						<ul className='mt-3 grid gap-4 sm:grid-cols-2'>
							{c.makers.map((m) => (
								<li key={m.name} className='rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-5'>
									{m.honour ? <p className='mb-1 font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]'>{m.honour}</p> : null}
									<p className={`${serif} text-[1rem] font-bold`}>{m.name}</p>
									{m.town ? <p className='text-[0.78125rem] text-[var(--ink-3)]'>{m.town}</p> : null}
									<p className='mt-1 text-[0.84375rem] leading-[1.55] text-[var(--ink-2)]'>{m.note}</p>
									<a href={m.source} target='_blank' rel='noreferrer' className={`mt-2 ${source}`}>
										Source <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
									</a>
								</li>
							))}
						</ul>
					</>
				) : null}
				{towns.length ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Where it is made</h3>
						<ul className='mt-3 flex flex-wrap gap-2'>
							{towns.map(({ label: t, town }) => (
								<li key={t}>
									{town?.href ? (
										<Link href={town.href} className='inline-flex items-center gap-1 rounded-full border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-1.5 text-[0.8125rem] text-[var(--ink-2)] hover:text-[var(--ink)]'>
											<MapPinIcon size={13} aria-hidden='true' /> {t} <span className='text-[var(--ink-3)]'>· {town.province}</span>
										</Link>
									) : (
										<span className='inline-flex items-center gap-1 rounded-full border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-1.5 text-[0.8125rem] text-[var(--ink-2)]'>
											<MapPinIcon size={13} aria-hidden='true' /> {t}
										</span>
									)}
								</li>
							))}
						</ul>
						<p className='mt-2 text-[0.75rem] text-[var(--ink-3)]'>Each town opens in the Directory: its mayor, its offices and how to reach them.</p>
					</>
				) : null}
				{c.heritage?.length ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Heritage</h3>
						<ul className='mt-3 space-y-3'>
							{c.heritage.map((h) => (
								<li key={h.status} className='border-l-2 border-[#c89b4a] pl-3 text-[0.875rem] leading-[1.6] text-[var(--ink-2)]'>
									<span className='font-semibold text-[var(--ink)]'>
										{h.status}, {h.body}.
									</span>{' '}
									{h.note}{' '}
									<a href={h.source} target='_blank' rel='noreferrer' className={source}>
										Source <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
									</a>
								</li>
							))}
						</ul>
					</>
				) : null}
			</div>

			<div>
				<h2 className={`${serif} text-[1.625rem] font-bold`}>Where to see it</h2>
				{c.where_to_see.length ? (
					<ul className='mt-4 divide-y divide-[var(--rule-soft)] rounded-2xl border border-[var(--rule)] bg-[var(--paper)] px-5'>
						{c.where_to_see.map((w) => (
							<li key={w.name} className='py-4'>
								<p className={`${serif} text-[1.0625rem] font-bold`}>{w.name}</p>
								<p className='mt-0.5 flex items-center gap-1 text-[0.8125rem] text-[var(--ink-3)]'>
									<MapPinIcon size={13} aria-hidden='true' /> {[w.place, w.month].filter(Boolean).join(' · ')}
								</p>
								<p className='mt-1.5 text-[0.875rem] leading-[1.6] text-[var(--ink-2)]'>{w.note}</p>
								<a href={w.source} target='_blank' rel='noreferrer' className={`mt-1.5 ${source}`}>
									Source <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
								</a>
							</li>
						))}
					</ul>
				) : (
					<p className='mt-3 text-[0.875rem] text-[var(--ink-3)]'>Made in {made}; no shop, centre or festival for it found in a source yet.</p>
				)}
				{fests.length ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Festivals nearby</h3>
						<ul className='mt-2 divide-y divide-[var(--rule-soft)] border-y border-[var(--rule-soft)]'>
							{fests.map((f) => (
								<li key={f.name} className='py-3'>
									<p className={`${serif} text-[1rem] font-bold`}>{f.name}</p>
									<p className='text-[0.78125rem] text-[var(--ink-3)]'>{[f.month, f.place].filter(Boolean).join(' · ')}</p>
									<a href={f.source} target='_blank' rel='noreferrer' className={`mt-1 ${source}`}>
										Source <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
									</a>
								</li>
							))}
						</ul>
					</>
				) : null}

				<h2 className={`${serif} mt-12 text-[1.625rem] font-bold`}>Where to buy it</h2>
				{c.buy?.length ? (
					<ul className='mt-4 divide-y divide-[var(--rule-soft)] rounded-2xl border border-[var(--rule)] bg-[var(--paper)] px-5'>
						{c.buy.map((b) => (
							<li key={b.name + b.place} className='py-4'>
								<p className='font-[family-name:var(--font-display)] text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]'>{BUY_KIND[b.kind]}</p>
								<p className={`${serif} text-[1.0625rem] font-bold`}>{b.url ? <a href={b.url} target='_blank' rel='noreferrer' className='hover:text-[var(--accent)]'>{b.name}</a> : b.name}</p>
								<p className='mt-0.5 flex items-center gap-1 text-[0.8125rem] text-[var(--ink-3)]'>
									<MapPinIcon size={13} aria-hidden='true' /> {b.place}
								</p>
								<p className='mt-1.5 text-[0.875rem] leading-[1.6] text-[var(--ink-2)]'>{b.note}</p>
								<a href={b.source} target='_blank' rel='noreferrer' className={`mt-1.5 ${source}`}>
									Source, {monthYear(b.as_of)} <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
								</a>
							</li>
						))}
					</ul>
				) : (
					<p className='mt-3 text-[0.875rem] text-[var(--ink-3)]'>No shop, fair or cooperative selling it found in a source yet.</p>
				)}

				{prices.length > 1 ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Prices</h3>
						<ul className='mt-2 space-y-2.5'>
							{prices.map((pr) => (
								<li key={pr.source + pr.text} className='text-[0.84375rem] leading-[1.55] text-[var(--ink-2)]'>
									{pr.text}.{' '}
									<a href={pr.source} target='_blank' rel='noreferrer' className={source}>
										{monthYear(pr.as_of)} <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
									</a>
								</li>
							))}
						</ul>
					</>
				) : null}

				{places.length ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>While you are there</h3>
						<ul className='mt-2 space-y-1.5 text-[0.875rem]'>
							{places.map((pl) => (
								<li key={pl.slug}>
									<Link href={`https://travel.betterbarmm.com/places/${pl.slug}`} className='text-[var(--accent)] underline decoration-[var(--rule-soft)] underline-offset-4 hover:decoration-[var(--accent)]'>
										{pl.name}
									</Link>{' '}
									<span className='text-[0.78125rem] text-[var(--ink-3)]'>· {pl.municipality}</span>
								</li>
							))}
						</ul>
					</>
				) : null}

				{c.spend?.length ? (
					<>
						<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Public money</h3>
						<ul className='mt-2 space-y-3'>
							{c.spend.map((x) => (
								<li key={x.source} className='text-[0.84375rem] leading-[1.55] text-[var(--ink-2)]'>
									{x.title}. <span className='text-[var(--ink-3)]'>{x.by}, {monthYear(x.date.slice(0, 7))}{x.amount ? `, ${peso(x.amount)}` : ''}.</span>{' '}
									<a href={x.source} target='_blank' rel='noreferrer' className={source}>
										Bid notice <ArrowUpRightIcon size={10} weight='bold' aria-hidden='true' />
									</a>
								</li>
							))}
						</ul>
					</>
				) : null}

				<h3 className={`${label} mt-10 text-[var(--ink-3)]`}>Read more</h3>
				<ul className='mt-2 space-y-1.5 text-[0.8125rem]'>
					{c.sources.map((s) => (
						<li key={s}>
							<a href={s} target='_blank' rel='noreferrer' className='break-all text-[var(--accent)] underline decoration-[var(--rule-soft)] underline-offset-4 hover:decoration-[var(--accent)]'>
								{sourceLabel(s)}
							</a>
						</li>
					))}
				</ul>

			</div>
		</section>

		{/* What a reader can add: its own band, between the craft and the others like it. */}
		<section className='tv-ask'>
			<div className='mx-auto grid max-w-[84rem] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-x-20 lg:py-24'>
				<div>
					<p className={`${label} text-[var(--accent)]`}>Help complete this page</p>
					<h2 className={`${serif} mt-3 text-[clamp(1.75rem,3.4vw,2.6rem)] font-extrabold leading-[1.12] text-[var(--ink)]`}>Know more about the {c.name.toLowerCase().startsWith('the ') ? c.name.slice(4) : c.name}?</h2>
					<p className='mt-4 max-w-xl text-[0.9375rem] leading-[1.7] text-[var(--ink-2)]'>Send it with a source, a link, a document or how you know, and it is checked before it goes up.</p>
					<a href={mailto(c)} className='mt-7 inline-flex items-center gap-2 rounded-full bg-[var(--accent-fill)] px-6 py-3 font-[family-name:var(--font-display)] text-[0.9375rem] font-semibold text-white transition hover:brightness-110'>
						<EnvelopeSimpleIcon size={16} weight='bold' aria-hidden='true' /> Send it
					</a>
				</div>
				<ul className='grid gap-2.5 sm:grid-cols-2'>
					{[
						['A maker', 'Who makes it, and where'],
						['A place to buy it', 'A shop, a centre, a fair'],
						['A price', 'What it sells for, and when'],
						['A photo you took', 'Of the craft or its making'],
						['A correction', 'Anything here that is wrong'],
					].map(([what, note]) => (
						<li key={what} className='rounded-2xl border border-[var(--rule)] bg-[var(--paper)] p-5 last:sm:col-span-2'>
							<p className={`${serif} text-[1.0625rem] font-bold text-[var(--ink)]`}>{what}</p>
							<p className='mt-1 text-[0.84375rem] leading-[1.5] text-[var(--ink-3)]'>{note}</p>
						</li>
					))}
				</ul>
			</div>
		</section>

		<section>
			<div className='mx-auto max-w-[84rem] px-4 py-20 sm:px-6 lg:py-28'>
				<h2 className='dv-title'>More from the region</h2>
				<ul className='mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
					{others.map((o) => (
						<li key={o.slug}>
							<CraftCard c={o} replace plain />
						</li>
					))}
				</ul>
			</div>
		</section>
		</>
	)
}
