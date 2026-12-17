import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount, useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { IconButton } from "../../src/IconButton.tsx"
import { MetroIcon } from "../../src/MetroIcon.tsx"
import { SigilMark } from "../../src/SigilMark.tsx"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import { chapterAt, clock } from "./disc-data.ts"
import {
	enter,
	menuNamed,
	playerAtom,
	pressAtom,
	skip,
	steer,
	toMenu,
	watch,
} from "./disc-state.ts"
import css from "./DiscLive.module.css"
import { DiscScreen } from "./DiscScreen.tsx"

const ARROWS: Record<string, [x: number, y: number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
}

/** The quarters of the wheel. */
const STEPS = [
	{ way: `up`, label: `Up`, x: 0, y: -1 },
	{ way: `left`, label: `Left`, x: -1, y: 0 },
	{ way: `right`, label: `Right`, x: 1, y: 0 },
	{ way: `down`, label: `Down`, x: 0, y: 1 },
] as const

/**
 * The disc in a player, and the remote for it. It plays the last disc that
 * was pressed, not the one being edited, and the seal in the corner of the
 * glass says which that is. The remote is a wheel with a key at each corner,
 * and whichever of them is under the pointer opens onto the sky.
 * The keyboard's keys are a player's too: arrows and Enter, `m`
 * for the menu, `s` for subtitles.
 */
export function DiscLive(): SpaElement {
	const getPlayer = useGetter(playerAtom)
	const getPress = useGetter(pressAtom)
	let stop = (): void => {}
	onMount(() => {
		stop = watch()
	})
	onCleanup(() => {
		stop()
	})
	const lit = (): string | undefined =>
		menuNamed(getPress().disc, getPlayer().menu)?.layers.filter(
			({ kind }) => kind === `button`,
		)[getPlayer().lit]?.id
	const place = (): string => {
		const { menu, time } = getPlayer()
		if (menu !== undefined) return `${menu} menu`
		const { disc } = getPress()
		return `${disc.chapters[chapterAt(disc, time)]?.name} ${clock(time)}`
	}
	const toggle = (): void => {
		setState(playerAtom, (now) => ({ ...now, subtitles: !now.subtitles }))
	}
	return (
		<disc-live
			class={css.class}
			tabIndex={0}
			role="group"
			aria-label="The disc in the player"
			onKeyDown={(event) => {
				const arrow = ARROWS[event.key]
				if (arrow !== undefined) steer(...arrow)
				else if (event.key === `Enter` && event.target === event.currentTarget)
					enter()
				else if (event.key === `m`) toMenu()
				else if (event.key === `s`) toggle()
				else return
				event.preventDefault()
			}}
		>
			<live-glass>
				<DiscScreen
					disc={getPress().disc}
					menu={getPlayer().menu}
					time={getPlayer().time}
					lit={lit()}
					subtitles={getPlayer().subtitles}
				/>
				<glass-seal>
					<SigilMark
						name={getPress().done[0]?.id ?? ``}
						look="ink"
						width="33px"
					/>
				</glass-seal>
			</live-glass>
			<live-said>
				<span>{place()}</span>
				<small>disc {getPress().done[0]?.id}</small>
			</live-said>
			<live-remote>
				<remote-wheel>
					{STEPS.map(({ way, label, x, y }) => (
						<button
							key={way}
							type="button"
							data-way={way}
							aria-label={label}
							title={label}
							onClick={() => {
								steer(x, y)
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
						<button type="button" onClick={enter}>
							<hub-sky>
								<SkyWindow depth="type" />
							</hub-sky>
							ok
						</button>
					</wheel-hub>
				</remote-wheel>
				<remote-key data-at="menu">
					<key-sky>
						<SkyWindow depth="type" />
					</key-sky>
					<IconButton icon="list" label="Menu" onClick={toMenu} />
				</remote-key>
				<remote-key data-at="subtitles">
					<key-sky>
						<SkyWindow depth="type" />
					</key-sky>
					<IconButton
						icon="subtitles"
						label="Subtitles"
						pressed={getPlayer().subtitles}
						onClick={toggle}
					/>
				</remote-key>
				<remote-key data-at="before">
					<key-sky>
						<SkyWindow depth="type" />
					</key-sky>
					<IconButton
						icon="skip-back"
						label="Chapter before"
						onClick={() => {
							skip(-1)
						}}
					/>
				</remote-key>
				<remote-key data-at="after">
					<key-sky>
						<SkyWindow depth="type" />
					</key-sky>
					<IconButton
						icon="skip-forward"
						label="Chapter after"
						onClick={() => {
							skip(1)
						}}
					/>
				</remote-key>
			</live-remote>
		</disc-live>
	)
}
