import type { SpaElement } from "@atom.io/spa"
import { onMount, useGetter } from "@atom.io/spa"
import type { IconName } from "overlake"
import { IconButton, MetroIcon, SigilMark, SkyWindow } from "overlake"

import type { Way } from "../model/buttons.ts"
import { buttonsOf } from "../model/buttons.ts"
import type { Disc, Menu, Track } from "../model/disc.ts"
import { chapterAt, clock, menuNamed, trackNamed } from "../model/disc.ts"
import { discSelector } from "./disc-state.ts"
import css from "./DiscPlayer.module.css"
import { MenuPicture } from "./MenuPicture.tsx"
import {
	cameTo,
	enter,
	insert,
	playerAtom,
	skip,
	steer,
	toggleSubtitles,
	toMenu,
} from "./player-state.ts"
import { TrackScreen } from "./TrackScreen.tsx"

/** The quarters of the wheel. */
const QUARTERS: readonly { way: Way; label: string }[] = [
	{ way: `up`, label: `Up` },
	{ way: `left`, label: `Left` },
	{ way: `right`, label: `Right` },
	{ way: `down`, label: `Down` },
]

/** The keys in the corners that the wheel leaves. */
const KEYS: readonly {
	at: string
	icon: IconName
	label: string
	run: () => void
}[] = [
	{ at: `menu`, icon: `list`, label: `Menu`, run: toMenu },
	{
		at: `subtitles`,
		icon: `subtitles`,
		label: `Subtitles`,
		run: toggleSubtitles,
	},
	{
		at: `before`,
		icon: `skip-back`,
		label: `Chapter before`,
		run: () => skip(-1),
	},
	{
		at: `after`,
		icon: `skip-forward`,
		label: `Chapter after`,
		run: () => skip(1),
	},
]

/**
 * The disc in a player, and the remote for it. The remote goes from button to
 * button by the same table that is pressed onto the disc, so what is out of
 * reach here is out of reach there.
 *
 * The remote is a wheel with a key at each corner, and whichever of them is
 * under the pointer opens onto the sky. The keys that move steer it as well.
 */
export function DiscPlayer(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getPlayer = useGetter(playerAtom)
	onMount(() => {
		insert()
	})
	const menu = (): Menu | undefined => {
		const disc = getDisc()
		return disc && menuNamed(disc, getPlayer().menu)
	}
	const track = (): Track | undefined => {
		const disc = getDisc()
		return disc && trackNamed(disc, getPlayer().track)
	}
	const lit = (): string | undefined =>
		buttonsOf(menu()?.items ?? [])[getPlayer().lit]?.id
	const place = (): string => {
		const now = track()
		if (now === undefined) return `${menu()?.name ?? `no`} menu`
		const chapter = now.chapters[chapterAt(now, getPlayer().time)]
		return `${now.name}, ${chapter?.name ?? ``}`
	}
	const time = (): string => {
		const now = track()
		return now === undefined ? `` : clock(getPlayer().time - now.from)
	}
	return (
		<disc-player class={css.class}>
			<player-screen>
				<screen-glass>
					{menu() === undefined ? null : (
						<MenuPicture disc={getDisc()!} menu={menu()!} lit={lit()} live />
					)}
					{track() === undefined ? null : (
						<TrackScreen
							disc={getDisc()!}
							track={track()!}
							time={getPlayer().time}
							rolling={!getPlayer().paused}
							sent={getPlayer().sent}
							subtitles={getPlayer().subtitles}
							onTime={cameTo}
						/>
					)}
				</screen-glass>
				<screen-said>
					<SigilMark name={getDisc()?.name ?? ``} look="ink" width="33px" />
					<span>
						<b>{getDisc()?.name}</b>
						{place()}
					</span>
					<time>{time()}</time>
				</screen-said>
			</player-screen>
			<player-remote role="group" aria-label="The remote">
				<remote-wheel>
					{QUARTERS.map(({ label, way }) => (
						<button
							key={way}
							type="button"
							tabIndex={-1}
							data-way={way}
							aria-label={label}
							title={label}
							onClick={() => {
								steer(way)
							}}
						>
							<way-sky>
								<SkyWindow depth="type" />
							</way-sky>
							<way-mark>
								<MetroIcon name="next" />
							</way-mark>
						</button>
					))}
					<wheel-hub>
						<button type="button" tabIndex={-1} onClick={enter}>
							<hub-sky>
								<SkyWindow depth="type" />
							</hub-sky>
							ok
						</button>
					</wheel-hub>
				</remote-wheel>
				{KEYS.map(({ at, icon, label, run }) => (
					<remote-key key={at} data-at={at}>
						<key-sky>
							<SkyWindow depth="type" />
						</key-sky>
						<IconButton
							icon={icon}
							label={label}
							pressed={at === `subtitles` ? getPlayer().subtitles : undefined}
							onClick={run}
						/>
					</remote-key>
				))}
			</player-remote>
		</disc-player>
	)
}
