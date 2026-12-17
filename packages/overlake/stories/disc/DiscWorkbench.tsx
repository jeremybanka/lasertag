import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { IconButton } from "../../src/IconButton.tsx"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import { SigilMark } from "../../src/SigilMark.tsx"
import { SkyLight } from "../../src/SkyLight.tsx"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import { chapterAt, clock } from "./disc-data.ts"
import {
	discSelector,
	historyAtom,
	play,
	playerAtom,
	pressAtom,
	redo,
	showingAtom,
	undo,
} from "./disc-state.ts"
import { DiscLive } from "./DiscLive.tsx"
import { DiscPicture } from "./DiscPicture.tsx"
import { DiscStrip } from "./DiscStrip.tsx"
import { DiscWords } from "./DiscWords.tsx"
import css from "./DiscWorkbench.module.css"

/**
 * A disc authoring tool that fits whatever it is given, from a phone to a
 * wall. One idea carries it across: the picture takes the start of the long
 * side, and the words follow. Tall, the words are under it, and wide, beside
 * it. With room to spare the disc in the player joins them, and past that the
 * room goes to the sky, not to longer lines.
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
	const where = (): string => {
		const showing = getShowing()
		if (`menu` in showing) return `${showing.menu} menu`
		const disc = getDisc()
		const chapter = disc.chapters[chapterAt(disc, showing.time)]
		return `${chapter?.name} ${clock(showing.time)}`
	}
	const id = (): string => getPress().pressing ?? getPress().done[0]?.id ?? ``
	return (
		<disc-workbench
			class={css.class}
			data-touch={props.touch ? `` : undefined}
			onKeyDown={(event) => {
				if (!(event.ctrlKey || event.metaKey) || event.key !== `z`) return
				event.preventDefault()
				if (event.shiftKey) redo()
				else undo()
			}}
		>
			<NoiseGrain />
			<bench-frame data-playing={getPlayer().playing ? `` : undefined}>
				<header>
					<small>{getDisc().name}</small>
					<span>{where()}</span>
				</header>
				<bench-stage>
					<DiscPicture />
					<DiscStrip />
				</bench-stage>
				<bench-words>
					<DiscWords />
				</bench-words>
				<bench-sky>
					<SkyLight x={[0, 1]} />
				</bench-sky>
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
							cells={9}
							width="27px"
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
