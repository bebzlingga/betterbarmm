import { AnchorIcon, BridgeIcon, BuildingsIcon, DotsThreeCircleIcon, DropIcon, HouseLineIcon, LightbulbIcon, PersonSimpleWalkIcon, RoadHorizonIcon, WavesIcon } from '@phosphor-icons/react/ssr'

/** Each kind of work's icon, on the map and at the head of a project's row. */
export const KIND_ICON: Record<string, typeof RoadHorizonIcon> = {
	Road: RoadHorizonIcon,
	Bridge: BridgeIcon,
	Footbridge: PersonSimpleWalkIcon,
	Water: DropIcon,
	'Flood control': WavesIcon,
	Port: AnchorIcon,
	Building: BuildingsIcon,
	Housing: HouseLineIcon,
	Lighting: LightbulbIcon,
	Other: DotsThreeCircleIcon,
}

/** The tile's size and corners, for its place in a list's skeleton. */
export const KIND_TILE = 'size-9 rounded-xl sm:size-11'

/** The icon beside a project in a list. The row names the kind in words, so it is hidden from screen readers. */
export function KindTile({ kind }: { kind?: string }) {
	const Icon = KIND_ICON[kind ?? ''] ?? DotsThreeCircleIcon
	return (
		<span aria-hidden='true' className={`grid shrink-0 place-items-center bg-[color-mix(in_srgb,var(--accent)_8%,var(--paper))] text-[var(--accent)] ${KIND_TILE}`}>
			<Icon size={22} />
		</span>
	)
}
