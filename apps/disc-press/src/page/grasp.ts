/** Taking hold of something with a pointer or a finger, and moving it. */
import type { Binding, DragOptions } from "overlake/foundations"
import { drag } from "overlake/foundations"

export type Grasp = {
	/** What a press takes hold of. With nothing in hand there is no drag. */
	onPress: (event: PointerEvent) => void
	/** Whether there is something in hand. */
	holding: () => boolean
	onStart?: () => void
	/** How far it has gone, in the screen's pixels. */
	onMove: (dx: number, dy: number, event: PointerEvent | undefined) => void
	onDrop: (event: PointerEvent | undefined) => void
	axis?: `both` | `x`
}

/**
 * Listen on whatever element a `ref` is given, and stop when it is taken away.
 * The page around it does not hear of the press: a finger that moves a thing
 * is not turning to the next view.
 */
export function graspRef(options: Grasp): {
	ref: (element: HTMLElement | null) => void
	now: () => HTMLElement | null
} {
	let here: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined
	const onPress = (event: PointerEvent): void => {
		if (event.button !== 0) return
		event.stopPropagation()
		options.onPress(event)
	}
	return {
		now: () => here,
		ref: (element) => {
			if (element === here) return
			here?.removeEventListener(`pointerdown`, onPress)
			dragged?.dispose()
			dragged = undefined
			here = element
			if (element === null) return
			// Ahead of the drag, which asks at once whether there is one.
			element.addEventListener(`pointerdown`, onPress)
			dragged = drag(element, {
				surface: `desk`,
				axis: options.axis ?? `both`,
				enabled: options.holding,
				onStart: () => options.onStart?.(),
				onMove: ({ dx, dy }, event) => options.onMove(dx, dy, event),
				onEnd: (_, event) => options.onDrop(event),
				onCancel: () => options.onDrop(undefined),
			})
		},
	}
}
