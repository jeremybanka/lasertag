import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { animate, exponentialEaseOut } from "./easing.ts"
import css from "./PanoramaView.module.css"

/** The panorama's flick, snap and entrance: 800ms on an exponential ease, exponent 5. */
const PAN_DURATION = 800
const panEase = exponentialEaseOut(5)
/** How far a mouse moves, in pixels, before the panorama calls it a drag. */
const DRAG_START = 10
/** A drag this share of a section, or a flick this fast, turns to the next. */
const DRAG_TURN = 0.2
const FLICK_SPEED = 0.4

type Drag = {
	pointer: number
	x: number
	from: number
	moved: boolean
	/** Pixels a millisecond, leftward positive, over the last movement. */
	speed: number
	at: number
	last: number
}

/**
 * A wide canvas seen through a narrow window. Three layers pan at three
 * speeds, all the same way: the sections fastest, the title slower, the
 * backdrop slowest. Each section stops short of the window's edge so the
 * next one peeks in.
 *
 * Fill it with `PanoramaItem`s. A finger's drag and flick use the browser's
 * own scroll snapping. A mouse drags it too, and on letting go it settles on
 * the nearest section, or the next one after a flick. The arrow keys pan one
 * section. All of these land on the original curve.
 *
 * The backdrop is `image`, or whatever is given as `backdrop`, such as a
 * `ContourBackdrop`. It travels a third as far as the title and is that much
 * wider than the window, so it is never cut off. `--panorama-backdrop-rate`
 * sets another share of the title's travel, and `--panorama-backdrop-width`
 * a width outright: its travel is then that width less the window's. Set
 * `distant` for a backdrop that is very far away, like the sky: it is barely
 * wider than the window and barely moves.
 */
export function PanoramaView(
	props: ForwardableProps<{
		title: string
		children?: Children
		image?: string
		backdrop?: Children
		distant?: boolean
	}>,
): SpaElement {
	let root: HTMLElement | null = null
	let track: HTMLElement | null = null
	let stop = (): void => {}
	onMount(() => {
		root?.style.setProperty(
			`--panorama-sections`,
			String(track?.children.length ?? 1),
		)
	})
	onCleanup(() => {
		stop()
	})
	const sectionWidth = (): number =>
		track?.firstElementChild?.getBoundingClientRect().width ?? 0
	const panTo = (index: number): void => {
		if (!track) return
		const element = track
		const width = sectionWidth()
		if (width === 0) return
		const from = element.scrollLeft
		const last = element.children.length - 1
		const to = Math.min(Math.max(index, 0), last) * width
		stop()
		if (to === from) {
			element.style.scrollSnapType = ``
			return
		}
		element.style.scrollSnapType = `none`
		stop = animate(
			PAN_DURATION,
			panEase,
			(progress) => {
				element.scrollLeft = from + (to - from) * progress
			},
			() => {
				element.style.scrollSnapType = ``
			},
		)
	}
	const panBy = (sections: number): void => {
		const width = sectionWidth()
		if (!track || width === 0) return
		panTo(Math.round(track.scrollLeft / width) + sections)
	}
	// A mouse has no scroll of its own to pan with, so its drag is done here.
	let drag: Drag | null = null
	let dragged = false
	const letGo = (event: PointerEvent): void => {
		if (drag === null || event.pointerId !== drag.pointer) return
		const { from, moved, speed, last } = drag
		drag = null
		if (!track || !moved) return
		const width = sectionWidth()
		if (width === 0) return
		const travelled = track.scrollLeft - from
		// A flick counts only if the mouse was still moving when it let go.
		const flick = performance.now() - last < 100 ? speed : 0
		const turn =
			Math.abs(travelled) > width * DRAG_TURN || Math.abs(flick) > FLICK_SPEED
				? Math.sign(Math.abs(flick) > FLICK_SPEED ? flick : travelled)
				: 0
		const whole = Math.trunc(travelled / width)
		panTo(Math.round(from / width) + whole + (whole === 0 ? turn : 0))
	}
	return (
		<panorama-view
			class={css.class}
			ref={(element) => {
				root = element
			}}
			data-distant={props.distant ? `` : undefined}
			style={{
				"--panorama-image": props.image ? `url("${props.image}")` : undefined,
			}}
		>
			<panorama-backdrop>{props.backdrop}</panorama-backdrop>
			<h1>{props.title}</h1>
			<panorama-track
				ref={(element) => {
					track = element
				}}
				tabIndex={0}
				role="region"
				aria-label={props.title}
				onPointerDown={(event) => {
					if (event.pointerType !== `mouse` || event.button !== 0) return
					stop()
					const now = performance.now()
					drag = {
						pointer: event.pointerId,
						x: event.clientX,
						from: event.currentTarget.scrollLeft,
						moved: false,
						speed: 0,
						at: event.clientX,
						last: now,
					}
					dragged = false
				}}
				onPointerMove={(event) => {
					if (drag === null || event.pointerId !== drag.pointer) return
					const element = event.currentTarget
					const by = event.clientX - drag.x
					if (!drag.moved) {
						if (Math.abs(by) < DRAG_START) return
						drag.moved = true
						dragged = true
						element.setPointerCapture(event.pointerId)
						element.style.scrollSnapType = `none`
					}
					const now = performance.now()
					if (now > drag.last) {
						drag.speed = (drag.at - event.clientX) / (now - drag.last)
					}
					drag.at = event.clientX
					drag.last = now
					element.scrollLeft = drag.from - by
				}}
				onPointerUp={letGo}
				onPointerCancel={letGo}
				// A picture would otherwise be picked up and carried off.
				onDragStart={(event) => {
					event.preventDefault()
				}}
				// The press that ended a drag is not a press on what was under it.
				onClickCapture={(event) => {
					if (!dragged) return
					dragged = false
					event.preventDefault()
					event.stopPropagation()
				}}
				onKeyDown={(event) => {
					if (event.target !== event.currentTarget) return
					if (event.key === `ArrowRight`) panBy(1)
					if (event.key === `ArrowLeft`) panBy(-1)
				}}
			>
				{props.children}
			</panorama-track>
		</panorama-view>
	)
}
