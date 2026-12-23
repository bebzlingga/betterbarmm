'use client'

import { CaretDownIcon, HandHeartIcon, SquaresFourIcon } from '@phosphor-icons/react'
import { EASE, ScrollProgress, UtilityBar, BrandLogo, UtilityMenuLinks } from '@betterbarmm/editorial'
import { AnimatePresence, motion } from 'motion/react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { ThemeToggle } from './theme-toggle'

/* The workspace's doors: the projects in their records, the map (full screen over the page it is opened from, so a
   hash, never a page of its own and never active), the statistics, and how to read it all. A group of one page is a
   plain link, not a menu. */
const groups = [
	{
		label: 'Projects',
		pages: [
			{ href: '/', label: 'Ministry projects' },
			{ href: '/?view=acts', label: 'In the budget Acts' },
			{ href: '/dpwh', label: 'DPWH projects' },
			{ href: '/contractors', label: 'Contractors' },
			{ href: '/towns', label: 'By town' },
			{ href: '/offices', label: 'Other offices' },
		],
	},
	{ label: 'Map', pages: [{ href: '#map', label: 'Map' }] },
	{ label: 'Statistics', pages: [{ href: '/statistics', label: 'Statistics' }] },
	{
		label: 'Learn',
		pages: [
			{ href: '/learn', label: 'How it works' },
			{ href: '/sources', label: 'Sources' },
		],
	},
]

/* On a phone the one-page groups share a heading of their own rather than each heading a list of one. */
const mobileGroups = [
	groups[0]!,
	{ label: 'Explore', pages: groups.filter((g) => g.pages.length === 1).flatMap((g) => g.pages) },
	...groups.slice(1).filter((g) => g.pages.length > 1),
]

/** A door: the map is a plain link, since the dialog opens on the hash changing, which a client navigation would not do. */
function Door({ href, ...rest }: { href: string } & Omit<React.ComponentProps<'a'>, 'href'> & { 'data-active'?: boolean }) {
	return href.startsWith('#') ? <a href={href} {...rest} /> : <Link href={href} {...rest} />
}

/** Opens on click; closes on Escape or a pointer landing outside it. The same
 *  menu as the budget workspace's bar. */
function Menu({ label, active, children }: { label: string; active: boolean; children: (close: () => void) => React.ReactNode }) {
	const [open, setOpen] = useState(false)
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		if (!open) return
		const onPointerDown = (event: PointerEvent) => {
			if (!ref.current?.contains(event.target as Node)) setOpen(false)
		}
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') setOpen(false)
		}
		document.addEventListener('pointerdown', onPointerDown)
		document.addEventListener('keydown', onKeyDown)
		return () => {
			document.removeEventListener('pointerdown', onPointerDown)
			document.removeEventListener('keydown', onKeyDown)
		}
	}, [open])

	return (
		<div ref={ref} className='relative'>
			<button
				type='button'
				aria-expanded={open}
				aria-haspopup='menu'
				onClick={() => setOpen((current) => !current)}
				data-active={active}
				data-open={open}
				className='nav-item flex cursor-pointer items-center gap-1.5'
			>
				{label}
				<motion.span
					animate={{ rotate: open ? 180 : 0 }}
					transition={{ duration: 0.3, ease: EASE }}
					className='text-[var(--ink-mute)]'
				>
					<CaretDownIcon size={13} weight='bold' aria-hidden='true' />
				</motion.span>
			</button>

			<AnimatePresence>
				{open ? (
					<motion.div
						initial={{ opacity: 0, y: -6, scaleY: 0.96 }}
						animate={{ opacity: 1, y: 0, scaleY: 1 }}
						exit={{ opacity: 0, y: -6, scaleY: 0.96 }}
						transition={{ duration: 0.24, ease: EASE }}
						style={{ originY: 0 }}
						className='nav-menu absolute right-0 top-full z-40 mt-1 w-[17rem] border border-[var(--rule)] bg-[var(--paper)] p-1 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.45)]'
					>
						{children(() => setOpen(false))}
					</motion.div>
				) : null}
			</AnimatePresence>
		</div>
	)
}

/** `?view=acts` marks the Acts' list on the front page. Read under a Suspense boundary, so a page prerendered without
 *  its query still prerenders its bars (the fallback: the same bars, read as no view). */
export function SiteNav() {
	return (
		<Suspense fallback={<Bars view='' />}>
			<WithView />
		</Suspense>
	)
}

function WithView() {
	return <Bars view={useSearchParams().get('view') ?? ''} />
}

function Bars({ view }: { view: string }) {
	const pathname = usePathname()
	const [isMenuOpen, setIsMenuOpen] = useState(false)
	const closeMenu = () => setIsMenuOpen(false)

	const isActive = (href: string) =>
		href.startsWith('#')
			? false
			: href === '/'
				? (pathname === '/' || pathname.startsWith('/projects')) && view !== 'acts'
				: href === '/?view=acts'
					? pathname === '/' && view === 'acts'
					: pathname === href || pathname.startsWith(`${href}/`)

	return (
		<>
			{/* The estate's strip, above the workspace's own bar. Not sticky:
			    it belongs to the top of the document, and the navigation a
			    reader actually needs mid-page is the bar under it. */}
			<UtilityBar
				base='https://betterbarmm.com'
				className='bb-strip site-strip bg-[var(--paper-2)]'
				switchIcon={<SquaresFourIcon size={13} weight='bold' aria-hidden='true' />}
				end={
					<>
						<ThemeToggle size='size-7' />
						{/* Phones have no room for it in the strip; the wrapper hides it,
						    since the button's own display would beat `hidden`. */}
						<span className='hidden self-stretch sm:flex'>
							<a
								href='https://betterbarmm.com/contribute'
								target='_blank'
								rel='noreferrer'
								className='bb-btn bb-btn-accent !px-4 !py-0 !text-[0.59375rem]'
							>
								<HandHeartIcon size={13} weight='fill' aria-hidden='true' />
								Contribute
							</a>
						</span>
					</>
				}
			/>

			{/* As travel's (user decision: the travel look): the masthead stays at the top of the page and scrolls away
			    with it, clear over the crimson header. `--sticky-top` is 0 here (globals.css) to match. */}
		<header
			data-menu={isMenuOpen}
			className='site-head relative z-30 border-b border-[var(--brass-line)] bg-[var(--paper)]/86 backdrop-blur-xl'
		>
			<div className='mx-auto max-w-[var(--bb-page-width)] px-8 sm:px-6 lg:px-8'>
				<div className='grid h-[calc(var(--site-header-h)-1px)] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-2'>
					<div className='flex min-w-0 items-center gap-3'>
						<a href='https://betterbarmm.com' onClick={closeMenu} className='w-fit shrink-0'>
							<BrandLogo className='text-[var(--ink)]' />
						</a>
						<span aria-hidden='true' className='hidden h-5 w-px bg-[var(--rule)] sm:block' />
						{/* The wordmark says BetterBARMM; this says which of its
						    workspaces you are in. */}
						<Link
							href='/'
							onClick={closeMenu}
							className='site-workspace hidden whitespace-nowrap font-[family-name:var(--font-display)] text-[0.65625rem] font-semibold uppercase leading-none tracking-[0.14em] text-[var(--brass)] transition hover:text-[var(--ink)] sm:block'
						>
							Public Works
						</Link>
					</div>

					{/* The menus sit on one line from 1280px; below that the menu button carries them. */}
					<nav className='hidden items-center justify-end gap-1 whitespace-nowrap md:flex'>
						{groups.map((group) =>
							group.pages.length === 1 ? (
								<Door key={group.label} href={group.pages[0]!.href} data-active={isActive(group.pages[0]!.href)} className='nav-item'>
									{group.label}
								</Door>
							) : (
								<Menu key={group.label} label={group.label} active={group.pages.some((p) => isActive(p.href))}>
									{(close) =>
										group.pages.map((page) => (
											<Link
												key={page.href}
												href={page.href}
												onClick={close}
												aria-current={isActive(page.href) ? 'page' : undefined}
												className='nav-menu-item'
											>
												{page.label}
											</Link>
										))
									}
								</Menu>
							),
						)}
					</nav>

					<div className='flex items-center justify-end gap-1.5'>
						<button
							type='button'
							aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
							aria-expanded={isMenuOpen}
							aria-controls='public-works-mobile-menu'
							onClick={() => setIsMenuOpen((current) => !current)}
							className='inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-[var(--ink)] text-[var(--ink)] transition hover:bg-[var(--ink)] hover:text-[var(--paper)] md:hidden'
						>
							<span className='sr-only'>{isMenuOpen ? 'Close menu' : 'Open menu'}</span>
							<span aria-hidden='true' className='flex h-2.5 w-4 flex-col justify-between'>
								<motion.span
									animate={isMenuOpen ? { rotate: 45, y: 4.5 } : { rotate: 0, y: 0 }}
									transition={{ duration: 0.3, ease: EASE }}
									className='block h-px bg-current'
								/>
								<motion.span
									animate={{ opacity: isMenuOpen ? 0 : 1 }}
									transition={{ duration: 0.2 }}
									className='block h-px bg-current'
								/>
								<motion.span
									animate={isMenuOpen ? { rotate: -45, y: -4.5 } : { rotate: 0, y: 0 }}
									transition={{ duration: 0.3, ease: EASE }}
									className='block h-px bg-current'
								/>
							</span>
						</button>
					</div>
				</div>
			</div>

			<AnimatePresence initial={false}>
				{isMenuOpen ? (
					<motion.div
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.34, ease: EASE }}
						className='overflow-hidden border-t border-[var(--rule)] bg-[var(--paper)] md:hidden'
					>
						<nav
							id='public-works-mobile-menu'
							aria-label='Mobile navigation'
							className='mx-auto max-w-[var(--bb-page-width)] px-8 py-6 sm:px-6 text-sm text-[var(--ink-2)] lg:px-8 max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-contain'
						>
							{mobileGroups.map((group, i) => (
								<div key={group.label} className={i ? 'mt-6' : ''}>
									<p className='bb-label'>{group.label}</p>
									<div className='mt-3 grid'>
										{group.pages.map((page) => (
											<Door
												key={page.href}
												href={page.href}
												onClick={closeMenu}
												data-active={isActive(page.href)}
												className='border-b border-[var(--rule-soft)] py-2.5 data-[active=true]:font-semibold data-[active=true]:text-[var(--accent)]'
											>
												{page.label}
											</Door>
										))}
									</div>
								</div>
							))}

							<UtilityMenuLinks base='https://betterbarmm.com' onNavigate={closeMenu} />
						</nav>
					</motion.div>
				) : null}
			</AnimatePresence>

			<ScrollProgress />
		</header>
		</>
	)
}
