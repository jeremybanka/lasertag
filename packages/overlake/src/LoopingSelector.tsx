import type { SpaElement } from "@atom.io/spa"
import { onCleanup } from "@atom.io/spa"

import css from "./LoopingSelector.module.css"

/** How many items are kept either side of the chosen one. */
const REACH = 4
/** How much wheel travel turns the wheel one item, in CSS pixels. */
const NOTCH = 100
/** How far a press may move and still be a tap, in CSS pixels. */
const SLOP = 5

/**
 * One wheel of a picker: a column of square items that goes around forever,
 * with the chosen one in the middle, filled with the accent color. Drag it,
 * flick the wheel over it, tap an item to bring it to the middle, or use the
 * arrow keys. The rest of the wheel shows only while it is being used.
 *
 * It keeps no state. `position` says how far the wheel has been turned, and
 * may be any whole number; `figure` and `caption` say what the item at a
 * position shows. An item whose `figure` is empty is a gap: the wheel will
 * not turn onto it. `onTurn` asks for the wheel to be turned.
 */
export function LoopingSelector(props: {
	label: string
	position: () => number
	figure: (position: number) => string
	caption?: (position: number) => string
	onTurn: (steps: number) => void
}): SpaElement {
	let wheel: HTMLElement | null = null
	let pulled = 0
	let distance = 0
	let rolled = 0
	let lastY = 0
	let dragging = false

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
		const scale = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 40 : 1
		rolled += event.deltaY * scale
		while (Math.abs(rolled) >= NOTCH) {
			const way = rolled > 0 ? 1 : -1
			rolled -= way * NOTCH
			turn(way)
		}
	}
	const slots = (): number[] =>
		Array.from(
			{ length: REACH * 2 + 1 },
			(_, index) => props.position() - REACH + index,
		)

	onCleanup(() => {
		wheel?.removeEventListener(`wheel`, onWheel)
	})

	return (
		<looping-selector class={css.class}>
			<ol
				role="listbox"
				tabIndex={0}
				aria-label={props.label}
				ref={(element) => {
					wheel?.removeEventListener(`wheel`, onWheel)
					wheel = element
					// Not passive: the wheel turns this, not the page.
					element?.addEventListener(`wheel`, onWheel, { passive: false })
				}}
				onKeyDown={(event) => {
					const steps =
						event.key === `ArrowDown` ? 1 : event.key === `ArrowUp` ? -1 : 0
					if (steps === 0) return
					event.preventDefault()
					turn(steps)
				}}
				onPointerDown={(event) => {
					if (event.button !== 0) return
					event.currentTarget.setPointerCapture(event.pointerId)
					event.currentTarget.focus({ preventScroll: true })
					dragging = true
					lastY = event.clientY
					pulled = 0
					distance = 0
				}}
				onPointerMove={(event) => {
					if (!dragging) return
					const list = event.currentTarget
					const step = pitch()
					const moved = event.clientY - lastY
					lastY = event.clientY
					distance += Math.abs(moved)
					pulled += moved
					if (distance > SLOP) list.dataset[`dragging`] = ``
					// Every item's height of travel hands the middle to the next.
					while (Math.abs(pulled) > step / 2) {
						const way = pulled > 0 ? -1 : 1
						if (!turn(way)) {
							pulled = Math.sign(pulled) * (step / 2)
							break
						}
						pulled += way * step
					}
					list.style.setProperty(`--pulled`, `${pulled}px`)
				}}
				onPointerUp={(event) => {
					if (!dragging) return
					const list = event.currentTarget
					dragging = false
					delete list.dataset[`dragging`]
					list.style.removeProperty(`--pulled`)
					if (distance > SLOP) return
					// A tap on an item brings it to the middle.
					// The wheel holds the pointer, so ask what is under it.
					const item = document
						.elementFromPoint(event.clientX, event.clientY)
						?.closest<HTMLElement>(`li`)
					const slot = Number(item?.dataset[`slot`])
					if (Number.isFinite(slot) && slot !== 0) turn(slot)
				}}
				onPointerCancel={(event) => {
					dragging = false
					delete event.currentTarget.dataset[`dragging`]
					event.currentTarget.style.removeProperty(`--pulled`)
				}}
			>
				{slots().map((position) => (
					<li
						key={position}
						role="option"
						aria-selected={position === props.position()}
						data-slot={position - props.position()}
						data-gap={props.figure(position) === `` ? `` : undefined}
						style={`--slot: ${position - props.position()}`}
					>
						<b>{props.figure(position)}</b>
						<small>{props.caption?.(position)}</small>
					</li>
				))}
			</ol>
		</looping-selector>
	)
}
