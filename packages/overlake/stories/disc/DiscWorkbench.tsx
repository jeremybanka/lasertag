import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { IconButton } from "../../src/IconButton.tsx"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import { SigilMark } from "../../src/SigilMark.tsx"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import { clock } from "./disc-data.ts"
import {
	discSelector,
	historyAtom,
	momentAtom,
	play,
	playerAtom,
	pressAtom,
	redo,
	show,
	showingAtom,
	undo,
} from "./disc-state.ts"
import { DiscLive } from "./DiscLive.tsx"
import { DiscPicture } from "./DiscPicture.tsx"
import { DiscTimeline } from "./DiscTimeline.tsx"
import { DiscWords } from "./DiscWords.tsx"
import css from "./DiscWorkbench.module.css"

/**
 * A disc authoring tool that fits whatever it is given, from a phone to a
 * wall. The picture is the work, so it takes the room first. It stands on an
 * opening onto the sky that hangs from the top of the window, with air all
 * round it for the handles. The bar stands on the bottom between the same
 * two margins, and the feature's timeline runs between the two. The words go
 * under the timeline when the window is tall, and beside the picture when it
 * is wide. With room to spare the disc in the player joins them, and what is
 * left after that is sky.
 *
 * Every part is here at every size, and the layout is only CSS, so nothing
 * is lost hold of while the window changes. How close things are packed
 * follows the pointer and not the width: `touch` says a finger is coming.
 */
export function DiscWorkbench(props: { touch?: boolean }): SpaElement {
	const getDisc = useGetter(discSelector)
	const getShowing = useGetter(showingAtom)
	const getHistory = useGetter(historyAtom)
	const getPress = useGetter(pressAtom)
	const getPlayer = useGetter(playerAtom)
	const getMoment = useGetter(momentAtom)
	const menu = (): string | undefined => {
		const showing = getShowing()
		return `menu` in showing ? showing.menu : undefined
	}
	const id = (): string => getPress().pressing ?? getPress().done[0]?.id ?? ``
	return (
		<disc-workbench
			class={css.class}
			data-touch={props.touch ? `` : undefined}
			// A press anywhere in it is enough for its keys to work.
			tabIndex={-1}
			onKeyDown={(event) => {
				if (!(event.ctrlKey || event.metaKey) || event.key !== `z`) return
				event.preventDefault()
				if (event.shiftKey) redo()
				else undo()
			}}
		>
			<NoiseGrain />
			<bench-frame data-playing={getPlayer().playing ? `` : undefined}>
				<bench-sky>
					<SkyWindow depth="type" />
				</bench-sky>
				<header>
					<small>{getDisc().name}</small>
					<nav>
						{getDisc().menus.map(({ id: name }) => (
							<button
								key={name}
								type="button"
								aria-current={menu() === name ? `true` : undefined}
								onClick={() => {
									show({ menu: name })
								}}
							>
								{name}
							</button>
						))}
						<button
							type="button"
							aria-current={menu() === undefined ? `true` : undefined}
							onClick={() => {
								show({ time: getMoment() })
							}}
						>
							subtitles
						</button>
					</nav>
					<span>{menu() === undefined ? clock(getMoment()) : ``}</span>
				</header>
				<bench-stage>
					<DiscPicture />
				</bench-stage>
				<bench-time>
					<DiscTimeline />
				</bench-time>
				<bench-words>
					<DiscWords />
				</bench-words>
				<bench-live>
					<DiscLive />
				</bench-live>
				<footer>
					<SkyWindow />
					<IconButton
						icon="undo"
						label="Undo"
						disabled={getHistory().past.length === 0}
						onClick={undo}
					/>
					<IconButton
						icon="redo"
						label="Redo"
						disabled={getHistory().future.length === 0}
						onClick={redo}
					/>
					<bar-said role="status">
						<SigilMark
							name={id()}
							look="ink"
							width="33px"
							arriving={getPress().pressing !== undefined}
						/>
						<span>
							<b>{getPress().pressing === undefined ? `ready` : `pressing`}</b>
							{id()}
						</span>
					</bar-said>
					<IconButton
						icon={getPlayer().playing ? `pause` : `play`}
						label={getPlayer().playing ? `Back to editing` : `Play the disc`}
						onClick={() => {
							play(!getPlayer().playing)
						}}
					/>
					<IconButton
						icon="download"
						label="Download the disc"
						disabled={getPress().pressing !== undefined}
					/>
				</footer>
			</bench-frame>
		</disc-workbench>
	)
}
