import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { CrossMarks } from "../../src/CrossMarks.tsx"
import type { Layer } from "./disc-data.ts"
import { PICTURE_HEIGHT, PICTURE_WIDTH } from "./disc-data.ts"
import {
	discSelector,
	editLayer,
	layerAtom,
	letGo,
	menuNamed,
	showingAtom,
} from "./disc-state.ts"
import css from "./DiscPicture.module.css"
import { DiscScreen, place } from "./DiscScreen.tsx"

const NUDGES: Record<string, [x: number, y: number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
}

type Grip = {
	layer: Layer
	/** Its corner was taken, not the whole of it. */
	corner: boolean
	x: number
	y: number
	/** Picture pixels to each of the screen's. */
	scale: number
}

/**
 * The picture as it is being made. A layer is taken in hand with a press and
 * moved by a second one, so a finger that only meant to choose does not also
 * move. What is in hand has four crosses at its corners, where the lines of
 * a box would meet, and no box over the picture. The last cross resizes it.
 */
export function DiscPicture(): SpaElement {
	const getDisc = useGetter(discSelector)
	const getShowing = useGetter(showingAtom)
	const getLayer = useGetter(layerAtom)
	let grip: Grip | undefined

	const menu = (): string | undefined => {
		const showing = getShowing()
		return `menu` in showing ? showing.menu : undefined
	}
	const time = (): number => {
		const showing = getShowing()
		return `time` in showing ? showing.time : 0
	}
	const layers = (): Layer[] => menuNamed(getDisc(), menu())?.layers ?? []

	const take = (event: PointerEvent, layer: Layer): void => {
		const target = event.currentTarget
		if (!(target instanceof HTMLElement)) return
		if (layer.id !== getLayer()) {
			letGo()
			setState(layerAtom, layer.id)
			return
		}
		const picture = target.closest(`disc-picture`)
		if (!picture) return
		target.setPointerCapture(event.pointerId)
		grip = {
			layer,
			corner:
				event.target instanceof Element &&
				event.target.closest(`grip-corner`) !== null,
			x: event.clientX,
			y: event.clientY,
			scale: PICTURE_WIDTH / picture.getBoundingClientRect().width,
		}
	}
	const move = (event: PointerEvent): void => {
		const id = menu()
		if (grip === undefined || id === undefined) return
		const { layer, corner, scale } = grip
		const dx = Math.round((event.clientX - grip.x) * scale)
		const dy = Math.round((event.clientY - grip.y) * scale)
		const within = (value: number, least: number, most: number): number =>
			Math.min(Math.max(value, least), most)
		editLayer(
			id,
			layer.id,
			`${corner ? `sized` : `moved`} ${layer.words}`,
			corner
				? {
						width: within(layer.width + dx, 16, PICTURE_WIDTH - layer.x),
						height: within(layer.height + dy, 16, PICTURE_HEIGHT - layer.y),
					}
				: {
						x: within(layer.x + dx, 0, PICTURE_WIDTH - layer.width),
						y: within(layer.y + dy, 0, PICTURE_HEIGHT - layer.height),
					},
		)
	}
	const drop = (): void => {
		if (grip) letGo()
		grip = undefined
	}

	return (
		<disc-picture class={css.class}>
			<DiscScreen disc={getDisc()} menu={menu()} time={time()} />
			{layers().map((layer) => (
				<button
					key={layer.id}
					type="button"
					aria-label={layer.words}
					aria-pressed={layer.id === getLayer()}
					style={place(layer)}
					onPointerDown={(event) => {
						take(event, layer)
					}}
					onPointerMove={move}
					onPointerUp={drop}
					onPointerCancel={drop}
					onKeyDown={(event) => {
						const nudge = NUDGES[event.key]
						const id = menu()
						if (nudge === undefined || id === undefined) return
						event.preventDefault()
						const far = event.shiftKey ? 10 : 1
						editLayer(id, layer.id, `moved ${layer.words}`, {
							x: layer.x + nudge[0] * far,
							y: layer.y + nudge[1] * far,
						})
					}}
					onFocus={() => {
						if (layer.id === getLayer()) return
						letGo()
						setState(layerAtom, layer.id)
					}}
				>
					{layer.id === getLayer() ? (
						<>
							<grip-marks>
								<CrossMarks size={14} strength={1} />
							</grip-marks>
							<grip-corner />
						</>
					) : null}
				</button>
			))}
		</disc-picture>
	)
}
