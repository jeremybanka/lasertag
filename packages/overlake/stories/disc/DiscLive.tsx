import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount, useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { IconButton } from "../../src/IconButton.tsx"
import { SigilMark } from "../../src/SigilMark.tsx"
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

/**
 * The disc in a player, and the remote for it. It plays the last disc that
 * was pressed, not the one being edited, and the seal in the corner of the
 * glass says which that is. The keys are a player's: arrows and Enter, `m`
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
						cells={9}
						width="27px"
					/>
				</glass-seal>
			</live-glass>
			<live-said>
				<span>{place()}</span>
				<small>disc {getPress().done[0]?.id}</small>
			</live-said>
			<live-remote>
				<remote-pad>
					<pad-up>
						<IconButton
							icon="back"
							label="Up"
							onClick={() => {
								steer(0, -1)
							}}
						/>
					</pad-up>
					<pad-left>
						<IconButton
							icon="back"
							label="Left"
							onClick={() => {
								steer(-1, 0)
							}}
						/>
					</pad-left>
					<button type="button" onClick={enter}>
						ok
					</button>
					<pad-right>
						<IconButton
							icon="next"
							label="Right"
							onClick={() => {
								steer(1, 0)
							}}
						/>
					</pad-right>
					<pad-down>
						<IconButton
							icon="next"
							label="Down"
							onClick={() => {
								steer(0, 1)
							}}
						/>
					</pad-down>
				</remote-pad>
				<remote-words>
					<button type="button" onClick={toMenu}>
						menu
					</button>
					<button
						type="button"
						onClick={() => {
							skip(-1)
						}}
					>
						chapter before
					</button>
					<button
						type="button"
						onClick={() => {
							skip(1)
						}}
					>
						chapter after
					</button>
					<button
						type="button"
						aria-pressed={getPlayer().subtitles}
						onClick={toggle}
					>
						subtitles {getPlayer().subtitles ? `on` : `off`}
					</button>
				</remote-words>
			</live-remote>
		</disc-live>
	)
}
