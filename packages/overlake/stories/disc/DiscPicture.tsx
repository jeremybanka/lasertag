import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { CrossMarks } from "../../src/CrossMarks.tsx"
import type { DragOptions } from "../../src/foundations/press.ts"
import { drag } from "../../src/foundations/press.ts"
import type { Binding } from "../../src/foundations/surface.ts"
import type { Cue, CueLook, Layer } from "./disc-data.ts"
import { cueAt, PICTURE_HEIGHT, PICTURE_WIDTH } from "./disc-data.ts"
import type { Edge, Guide } from "./disc-grips.ts"
import {
	levelsOf,
	moveBox,
	pull,
	scaleBox,
	sizeBox,
	within,
} from "./disc-grips.ts"
import {
	discSelector,
	editCue,
	editLayer,
	editLook,
	guideAtoms,
	layerAtom,
	letGo,
	menuNamed,
	showingAtom,
	takeCue,
	takeLayer,
	undo,
	writingAtoms,
} from "./disc-state.ts"
import css from "./DiscPicture.module.css"
import { cueStyle, DiscScreen, place } from "./DiscScreen.tsx"

const NUDGES: Record<string, [x: number, y: number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
}
const EDGES: Edge[] = [`n`, `e`, `s`, `w`, `nw`, `ne`, `sw`, `se`]
const CORNERS: Edge[] = [`nw`, `ne`, `sw`, `se`]
/** How near, in the screen's pixels, before a thing is pulled level. */
const REACH = 6
const TYPE = { least: 12, most: 96 }
const CUE = { least: 16, most: 64, side: 44, top: 24, bottom: 456 }

/** What a press took hold of, and where it goes as the pointer does. */
type Held = {
	cursor: string
	move: (dx: number, dy: number, event: PointerEvent | undefined) => Guide[]
}

/**
 * The picture as it is being made, worked on where it is. Press anything in
 * it and drag to move it. What is in hand has a cross at each corner and a
 * bar at each side to size it by, and no box over the picture. It is pulled
 * level with what it passes, and a line says what with; Alt lets it by. A
 * second press on words writes them where they stand.
 *
 * Subtitles are the same: dragged up, down or to a side, and sized by a
 * corner, which sets them all.
 */
export function DiscPicture(): SpaElement {
	const id = useId()
	const getDisc = useGetter(discSelector)
	const getShowing = useGetter(showingAtom)
	const getLayer = useGetter(layerAtom)
	const getGuides = useGetter(guideAtoms, id)
	const setGuides = useSetter(guideAtoms, id)
	const getWriting = useGetter(writingAtoms, id)
	const setWriting = useSetter(writingAtoms, id)
	const dispose = useDisposal()
	let picture: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined
	let held: Held | undefined
	/** It was already in hand when a finger came down on it. */
	let again = false
	/** The words before they were written over. */
	let before = ``

	const menu = (): string | undefined => {
		const showing = getShowing()
		return `menu` in showing ? showing.menu : undefined
	}
	const time = (): number => {
		const showing = getShowing()
		return `time` in showing ? showing.time : 0
	}
	const layers = (): Layer[] => menuNamed(getDisc(), menu())?.layers ?? []
	const inHand = (): Layer | undefined =>
		layers().find((layer) => layer.id === getLayer())
	const cue = (): Cue | undefined =>
		menu() === undefined ? cueAt(getDisc(), time()) : undefined
	const writable = (layer: Layer | undefined): boolean =>
		layer?.kind === `button` || layer?.kind === `label`
	/** Picture pixels to each of the screen's. */
	const scale = (): number =>
		PICTURE_WIDTH / (picture?.getBoundingClientRect().width || PICTURE_WIDTH)

	const holdLayer = (layer: Layer, edge: Edge | undefined): Held => {
		const on = menu() ?? ``
		const levels = levelsOf(layers().filter((each) => each.id !== layer.id))
		const reach = (event: PointerEvent | undefined): number =>
			event?.altKey ? 0 : REACH * scale()
		if (edge === undefined) {
			return {
				cursor: `move`,
				move: (dx, dy, event) => {
					const to = moveBox(layer, dx, dy, levels, reach(event))
					const { x, y } = to.box
					editLayer(on, layer.id, `moved ${layer.words}`, { x, y })
					return to.guides
				},
			}
		}
		const cursor = `${edge}-resize`
		// Type keeps its shape: a corner sizes the letters with their box.
		if (writable(layer) && edge.length === 2) {
			return {
				cursor,
				move: (dx, dy) => {
					const { box, by } = scaleBox(
						layer,
						edge,
						dx,
						dy,
						TYPE.least / layer.size,
						TYPE.most / layer.size,
					)
					const { x, y, width, height } = box
					const size = Math.round(layer.size * by)
					const to = { x, y, width, height, size }
					editLayer(on, layer.id, `sized ${layer.words}`, to)
					return []
				},
			}
		}
		return {
			cursor,
			move: (dx, dy, event) => {
				const to = event?.shiftKey
					? {
							guides: [],
							box: scaleBox(layer, edge, dx, dy, 16 / layer.height, Infinity)
								.box,
						}
					: sizeBox(layer, edge, dx, dy, levels, reach(event))
				const { x, y, width, height } = to.box
				const what = { x, y, width, height }
				editLayer(on, layer.id, `sized ${layer.words}`, what)
				return to.guides
			},
		}
	}

	const holdCue = (hand: HTMLElement, edge: Edge | undefined): Held => {
		const { look } = getDisc()
		const box = hand.getBoundingClientRect()
		const width = box.width * scale()
		const height = box.height * scale()
		if (edge !== undefined) {
			const west = edge.includes(`w`)
			const north = edge.includes(`n`)
			// Set from the middle, words grow both ways at once.
			const both = look.align === `center` ? 2 : 1
			return {
				cursor: `${edge}-resize`,
				move: (dx, dy) => {
					const wide = (both * (west ? -dx : dx)) / width
					const tall = (north ? -dy : dy) / height
					const led = Math.abs(wide) > Math.abs(tall) ? wide : tall
					const size = Math.round(
						within(look.size * (1 + led), CUE.least, CUE.most),
					)
					const grown = height * (size / look.size - 1)
					const y = Math.round(north ? look.y - grown : look.y)
					editLook(`sized the subtitles`, { size, y: within(y, 0, 440) })
					return []
				},
			}
		}
		const middles: Record<CueLook[`align`], number> = {
			left: CUE.side + width / 2,
			center: PICTURE_WIDTH / 2,
			right: PICTURE_WIDTH - CUE.side - width / 2,
		}
		const lines: Record<CueLook[`align`], number> = {
			left: CUE.side,
			center: PICTURE_WIDTH / 2,
			right: PICTURE_WIDTH - CUE.side,
		}
		return {
			cursor: `move`,
			move: (dx, dy, event) => {
				const at = middles[look.align] + dx
				const near = (align: CueLook[`align`]): number =>
					Math.abs(middles[align] - at)
				const align = ([`center`, `left`, `right`] as const).reduce(
					(best, each) => (near(each) < near(best) ? each : best),
				)
				const top = look.y + dy
				const pulled = pull(
					[top, top + height / 2, top + height],
					[CUE.top, PICTURE_HEIGHT / 2, CUE.bottom],
					event?.altKey ? 0 : REACH * scale(),
				)
				const y = Math.round(
					within(top + (pulled?.by ?? 0), 0, PICTURE_HEIGHT - height),
				)
				editLook(`moved the subtitles`, { align, y })
				return [
					{ axis: `x`, at: lines[align] },
					...(pulled ? [{ axis: `y` as const, at: pulled.at }] : []),
				]
			},
		}
	}

	const onPress = (event: PointerEvent): void => {
		held = undefined
		if (event.button !== 0 || !(event.target instanceof Element)) return
		if (event.target.closest(`input, textarea`)) return
		const edge = event.target
			.closest(`[data-edge]`)
			?.getAttribute(`data-edge`) as Edge | undefined
		if (menu() === undefined) {
			const hand = picture?.querySelector(`cue-hand`)
			if (!(hand instanceof HTMLElement)) return
			if (edge === undefined && !hand.contains(event.target)) return
			again = event.pointerType === `touch`
			takeCue()
			held = holdCue(hand, edge)
			return
		}
		const pressed =
			edge === undefined
				? event.target.closest(`[data-layer]`)?.getAttribute(`data-layer`)
				: getLayer()
		const layer = layers().find((each) => each.id === pressed)
		if (layer === undefined) return
		again = event.pointerType === `touch` && layer.id === getLayer()
		takeLayer(layer.id)
		held = holdLayer(layer, edge)
	}
	const drop = (): void => {
		letGo()
		setGuides([])
		if (picture) picture.style.cursor = ``
		held = undefined
	}
	const dragging = (): DragOptions => ({
		surface: `desk`,
		enabled: () => held !== undefined,
		onStart: () => {
			again = false
			if (picture && held) picture.style.cursor = held.cursor
		},
		onMove: ({ dx, dy }, event) => {
			if (held) setGuides(held.move(dx * scale(), dy * scale(), event))
		},
		onEnd: drop,
		onCancel: drop,
	})

	const write = (what: string, words: string): void => {
		letGo()
		if (what !== `cue`) takeLayer(what)
		before = words
		setWriting(what)
	}
	const written = (): void => {
		setWriting(undefined)
		letGo()
	}
	/** Come to the words as they appear, with all of them ready to replace. */
	const arrive = (
		field: HTMLInputElement | HTMLTextAreaElement | null,
	): void => {
		queueMicrotask(() => {
			if (!field?.isConnected || document.activeElement === field) return
			field.focus()
			field.select()
		})
	}
	const onWritingKey = (event: KeyboardEvent, now: string): void => {
		event.stopPropagation()
		if (event.key === `Escape` && now !== before) undo()
		if (event.key !== `Enter` && event.key !== `Escape`) return
		event.preventDefault()
		const back = picture?.querySelector(`[aria-pressed="true"]`)
		written()
		if (back instanceof HTMLElement) back.focus()
	}

	onCleanup(() => {
		picture?.removeEventListener(`pointerdown`, onPress)
		dragged?.dispose()
		dispose(guideAtoms, id)
		dispose(writingAtoms, id)
	})

	return (
		<disc-picture
			class={css.class}
			ref={(element) => {
				if (element === picture) return
				picture?.removeEventListener(`pointerdown`, onPress)
				dragged?.dispose()
				picture = element
				// Ahead of the drag, which asks at once whether there is one.
				element?.addEventListener(`pointerdown`, onPress)
				dragged = element === null ? undefined : drag(element, dragging())
			}}
		>
			<DiscScreen
				disc={getDisc()}
				menu={menu()}
				time={time()}
				writing={getWriting()}
			/>
			{layers().map((layer) => (
				<button
					key={layer.id}
					type="button"
					data-content=""
					data-layer={layer.id}
					aria-label={layer.words}
					aria-pressed={layer.id === getLayer()}
					style={place(layer)}
					onClick={() => {
						if (again && writable(layer)) write(layer.id, layer.words)
						again = false
					}}
					onDblClick={() => {
						if (writable(layer)) write(layer.id, layer.words)
					}}
					onKeyDown={(event) => {
						const nudge = NUDGES[event.key]
						const on = menu()
						if (on === undefined) return
						if (event.key === `Enter` && writable(layer)) {
							event.preventDefault()
							write(layer.id, layer.words)
						}
						if (nudge === undefined) return
						event.preventDefault()
						const far = event.shiftKey ? 10 : 1
						editLayer(on, layer.id, `moved ${layer.words}`, {
							x: within(
								layer.x + nudge[0] * far,
								0,
								PICTURE_WIDTH - layer.width,
							),
							y: within(
								layer.y + nudge[1] * far,
								0,
								PICTURE_HEIGHT - layer.height,
							),
						})
					}}
					onKeyUp={letGo}
					onFocus={() => {
						takeLayer(layer.id)
					}}
				/>
			))}
			{inHand() === undefined ? null : (
				<picture-hand
					data-writing={getWriting() === undefined ? undefined : ``}
					style={place(inHand() as Layer)}
					onMouseDown={(event) => {
						// The keys stay with what is in hand.
						event.preventDefault()
					}}
				>
					<hand-marks>
						<CrossMarks size={14} strength={1} />
					</hand-marks>
					{EDGES.map((edge) => (
						<hand-edge
							key={edge}
							data-edge={edge}
							style={{ cursor: `${edge}-resize` }}
						/>
					))}
				</picture-hand>
			)}
			{getWriting() !== undefined && getWriting() === inHand()?.id ? (
				<input
					type="text"
					aria-label="What it says"
					data-kind={inHand()?.kind}
					spellcheck={false}
					autocomplete="off"
					style={{
						...place(inHand() as Layer),
						"--layer-size": inHand()?.size ?? 0,
					}}
					value={inHand()?.words ?? ``}
					ref={arrive}
					onInput={(event) => {
						editLayer(menu() ?? ``, inHand()?.id ?? ``, `rewrote ${before}`, {
							words: event.currentTarget.value,
						})
					}}
					onBlur={written}
					onKeyDown={(event) => {
						onWritingKey(event, event.currentTarget.value)
					}}
				/>
			) : null}
			{cue() === undefined ? null : (
				<picture-cue style={cueStyle(getDisc().look)}>
					{getWriting() === `cue` ? (
						<textarea
							aria-label="What the subtitle says"
							rows={1}
							spellcheck={false}
							value={cue()?.words ?? ``}
							ref={arrive}
							onInput={(event) => {
								editCue(cue()?.id ?? ``, `rewrote a subtitle`, {
									words: event.currentTarget.value,
								})
							}}
							onBlur={written}
							onKeyDown={(event) => {
								onWritingKey(event, event.currentTarget.value)
							}}
						/>
					) : (
						<cue-hand>
							<button
								type="button"
								data-content=""
								aria-label={`Subtitle: ${cue()?.words}`}
								aria-pressed="true"
								onClick={() => {
									if (again) write(`cue`, cue()?.words ?? ``)
									again = false
								}}
								onDblClick={() => {
									write(`cue`, cue()?.words ?? ``)
								}}
								onKeyDown={(event) => {
									const nudge = NUDGES[event.key]
									if (event.key === `Enter`) {
										event.preventDefault()
										write(`cue`, cue()?.words ?? ``)
									}
									if (nudge === undefined) return
									event.preventDefault()
									const { look } = getDisc()
									const far = event.shiftKey ? 10 : 1
									const sides = [`left`, `center`, `right`] as const
									const side = sides.indexOf(look.align) + nudge[0]
									editLook(`moved the subtitles`, {
										align: sides[side] ?? look.align,
										y: within(look.y + nudge[1] * far, 0, 430),
									})
								}}
								onKeyUp={letGo}
							>
								{cue()?.words}
							</button>
							<hand-marks>
								<CrossMarks size={14} strength={1} />
							</hand-marks>
							{CORNERS.map((edge) => (
								<hand-edge
									key={edge}
									data-edge={edge}
									style={{ cursor: `${edge}-resize` }}
								/>
							))}
						</cue-hand>
					)}
				</picture-cue>
			)}
			{getGuides().map(({ axis, at }) => (
				<picture-guide
					key={axis}
					data-axis={axis}
					style={{
						[axis === `x` ? `left` : `top`]:
							`${(at / (axis === `x` ? PICTURE_WIDTH : PICTURE_HEIGHT)) * 100}%`,
					}}
				/>
			))}
		</disc-picture>
	)
}
