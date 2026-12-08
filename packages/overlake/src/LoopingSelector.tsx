import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup } from "@atom.io/spa"

import type { DragOptions } from "./foundations/press.ts"
import { drag } from "./foundations/press.ts"
import type { Binding } from "./foundations/surface.ts"
import { PHONE_WHEEL, WheelReader, wheelTravel } from "./foundations/wheel.ts"
import css from "./LoopingSelector.module.css"

/** How many items are kept either side of the chosen one. */
const REACH = 4

/** One item and the gap after it, in the toolkit's pixels: 136 and 12. */
const PITCH = 148

/**
 * One wheel of a picker: a column of square items that goes around forever,
 * with the chosen one in the middle, filled with the accent color. Drag it,
 * tap an item to bring it to the middle, or use the arrow keys. Flicked, it
 * spins on and slows as the toolkit's wheels did, and comes to rest on an
 * item; a touch catches it. A mouse's wheel turns it an item a click;
 * fingers on a trackpad carry it, an item for each notch of travel. The
 * rest of the wheel shows only while it is being used.
 *
 * It keeps no state. `position` says how far the wheel has been turned, and
 * may be any whole number; `figure` and `caption` say what the item at a
 * position shows. An item whose `figure` is empty is a gap: the wheel will
 * not turn onto it. `onTurn` asks for the wheel to be turned.
 */
export function LoopingSelector(
	props: ForwardableProps<{
		label: string
		position: () => number
		figure: (position: number) => string
		caption?: (position: number) => string
		onTurn: (steps: number) => void
	}>,
): SpaElement {
	let wheel: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined
	const reader = new WheelReader(PHONE_WHEEL)
	/** Trackpad travel not yet a whole item. */
	let carried = 0
	/** How far the drag has pulled the middle item from its place. */
	let pulled = 0
	let lastDy = 0

	const pitch = (): number => {
		const item = wheel?.querySelector(`li`)
		if (!wheel || !item) return 1
		const gap = Number.parseFloat(getComputedStyle(wheel).rowGap) || 0
		return item.getBoundingClientRect().height + gap
	}
	const turn = (steps: number): boolean => {
		const way = Math.sign(steps)
		let taken = 0
		// Stop at a gap instead of turning onto it.
		while (
			taken !== steps &&
			props.figure(props.position() + taken + way) !== ``
		) {
			taken += way
		}
		if (taken !== 0) props.onTurn(taken)
		return taken === steps
	}
	const onWheel = (event: WheelEvent): void => {
		event.preventDefault()
		const { dy } = wheelTravel(event)
		if (reader.hear(event)) {
			carried = 0
			reader.step(dy, (way) => {
				turn(way)
			})
			return
		}
		carried += dy
		while (Math.abs(carried) >= PHONE_WHEEL.notch) {
			const way = carried > 0 ? 1 : -1
			carried -= way * PHONE_WHEEL.notch
			turn(way)
		}
	}
	const letGo = (): void => {
		if (wheel === null) return
		delete wheel.dataset[`dragging`]
		wheel.style.removeProperty(`--pulled`)
	}
	const dragging = (): DragOptions => ({
		surface: `phone`,
		inertia: {
			scale: () => pitch() / PITCH,
			// A glide comes to rest with an item in the middle.
			snap: ({ dy }) => {
				const step = pitch()
				return { dx: 0, dy: Math.round((pulled + dy) / step) * step - pulled }
			},
		},
		onStart: () => {
			if (wheel !== null) wheel.dataset[`dragging`] = ``
			pulled = 0
			lastDy = 0
		},
		onMove: ({ dy }) => {
			if (wheel === null) return false
			const step = pitch()
			pulled += dy - lastDy
			lastDy = dy
			let open = true
			// Every item's height of travel hands the middle to the next.
			while (Math.abs(pulled) > step / 2) {
				const way = pulled > 0 ? -1 : 1
				if (!turn(way)) {
					pulled = Math.sign(pulled) * (step / 2)
					open = false
					break
				}
				pulled += way * step
			}
			wheel.style.setProperty(`--pulled`, `${pulled}px`)
			// At a gap, a glide stops.
			return open
		},
		onEnd: letGo,
		onCancel: letGo,
	})
	const slots = (): number[] =>
		Array.from(
			{ length: REACH * 2 + 1 },
			(_, index) => props.position() - REACH + index,
		)

	onCleanup(() => {
		wheel?.removeEventListener(`wheel`, onWheel)
		dragged?.dispose()
		reader.reset()
	})

	return (
		<looping-selector class={css.class}>
			<ol
				role="listbox"
				tabIndex={0}
				aria-label={props.label}
				ref={(element) => {
					if (element === wheel) return
					wheel?.removeEventListener(`wheel`, onWheel)
					dragged?.dispose()
					wheel = element
					dragged = undefined
					if (element === null) return
					// Not passive: the wheel turns this, not the page.
					element.addEventListener(`wheel`, onWheel, { passive: false })
					dragged = drag(element, dragging())
				}}
				onKeyDown={(event) => {
					const steps =
						event.key === `ArrowDown` ? 1 : event.key === `ArrowUp` ? -1 : 0
					if (steps === 0) return
					event.preventDefault()
					turn(steps)
				}}
				onPointerDown={(event) => {
					if (event.button === 0) {
						event.currentTarget.focus({ preventScroll: true })
					}
				}}
				onClick={(event) => {
					// A tap on an item brings it to the middle. A drag's end is no tap.
					const item =
						event.target instanceof Element
							? event.target.closest<HTMLElement>(`li`)
							: null
					const slot = Number(item?.dataset[`slot`])
					if (Number.isFinite(slot) && slot !== 0) turn(slot)
				}}
			>
				{slots().map((position) => (
					<li
						key={position}
						role="option"
						aria-selected={position === props.position()}
						data-slot={position - props.position()}
						data-gap={props.figure(position) === `` ? `` : undefined}
						style={{ "--slot": position - props.position() }}
					>
						<b>{props.figure(position)}</b>
						<small>{props.caption?.(position)}</small>
					</li>
				))}
			</ol>
		</looping-selector>
	)
}
