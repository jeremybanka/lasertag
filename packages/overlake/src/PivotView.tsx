import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { tokenEasing } from "./easing.ts"
import type { DragOptions } from "./foundations/press.ts"
import { drag, PHONE_SLOP } from "./foundations/press.ts"
import type { Binding } from "./foundations/surface.ts"
import type { PivotHeaders } from "./pivot-motion.ts"
import { pivotHeaders } from "./pivot-motion.ts"
import css from "./PivotView.module.css"
import { slideInLines } from "./slide-in.ts"
import { pivotAtoms, pivotTo } from "./state/pivot.ts"

/** How long the item takes to leave, and again to arrive. */
const SLIDE = 250

/**
 * Several views of the same thing, one at a time. The headers are a line of
 * large type that runs off the edge of the page: the selected header is at
 * full strength at the left and the rest are dimmed beside it.
 *
 * A pivot is a wheel. Flick or drag it sideways to turn to the next item or the
 * one before, and past the last item is the first again. Pressing a header
 * turns forward to it. The arrow keys turn it from the headers. As an item
 * arrives, its lines marked with `slideIn` come in on a slant; a `ListRow`'s
 * are marked already.
 *
 * `locked` holds it on the item it is showing, while that item is busy, such as
 * while its rows are being checked: the other headers go and it will not turn.
 *
 * This is the library's tabs.
 */
export function PivotView(
	props: ForwardableProps<{
		title: string
		items: { header: string; view: () => Children }[]
		name?: string
		locked?: boolean
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getSelection = useGetter(pivotAtoms, key)
	const setSelection = useSetter(pivotAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(pivotAtoms, key)
		})
	}
	let view: HTMLElement | null = null
	let strip: HTMLElement | null = null
	let tablist: HTMLElement | null = null
	let mirror: HTMLElement | null = null
	let headers: PivotHeaders | null = null
	let dragged: Binding<DragOptions> | undefined
	let busyUntil = 0

	const turn = (delta: -1 | 1): number => {
		const count = props.items.length
		const index = (getSelection().index + delta + count) % count
		setSelection(pivotTo(index, delta > 0 ? `forward` : `backward`))
		return index
	}
	const shown = (): HTMLElement | null =>
		view?.querySelector<HTMLElement>(
			`:scope > main > section[data-state="in"]`,
		) ?? null

	onCommit(getSelection, (selection, before) => {
		if (strip !== null && tablist !== null && mirror !== null) {
			headers ??= pivotHeaders(strip, tablist, mirror)
			if (before === undefined) headers.show(selection.index)
			else headers.move(before.index, selection.index, selection.direction)
		}
		if (before !== undefined) busyUntil = performance.now() + SLIDE * 2
		const arriving = shown()
		if (before !== undefined && before.index !== selection.index && arriving) {
			slideInLines(arriving, selection.direction)
		}
		// An item dragged aside keeps that place only while it leaves.
		const sections =
			view?.querySelectorAll<HTMLElement>(`:scope > main > section`) ?? []
		for (const section of sections) {
			if (section.dataset[`state`] !== `out`) {
				section.style.removeProperty(`--pan`)
			}
		}
	})
	/** A drag let go short of a turn: the item goes back to its place. */
	const release = (): void => {
		const section = shown()
		const pan = section?.style.getPropertyValue(`--pan`)
		if (section && pan) {
			section.style.removeProperty(`--pan`)
			section.animate(
				[{ transform: `translateX(${pan})` }, { transform: `translateX(0px)` }],
				{
					duration: SLIDE,
					easing: tokenEasing(
						getComputedStyle(section),
						`--ease-out-quartic`,
						`cubic-bezier(0.25, 1, 0.5, 1)`,
					),
				},
			)
		}
		headers?.restore(SLIDE)
	}
	/**
	 * Sideways only, past twelve reference pixels. Let go, a flick turns it
	 * whichever way it went, and so does a third of its width.
	 */
	const dragging = (): DragOptions => ({
		surface: `phone`,
		axis: `x`,
		slop: () =>
			(view &&
				Number.parseFloat(
					getComputedStyle(view).getPropertyValue(`--pivot-dead-zone`),
				)) ||
			PHONE_SLOP,
		enabled: () => props.items.length > 1 && !props.locked,
		onMove: ({ dx }) => {
			// The control ignores the finger while an item is still arriving.
			if (performance.now() < busyUntil) return
			shown()?.style.setProperty(`--pan`, `${dx}px`)
			headers?.pan(dx, view?.clientWidth ?? 0)
		},
		onEnd: ({ dx, flick }) => {
			const width = view?.clientWidth ?? 0
			if (flick !== 0) turn(flick < 0 ? 1 : -1)
			else if (Math.abs(dx) >= width / 3) turn(dx <= 0 ? 1 : -1)
			else release()
		},
		onCancel: release,
	})
	onCleanup(() => {
		dragged?.dispose()
	})

	const stateOf = (index: number): `idle` | `in` | `out` => {
		const selection = getSelection()
		if (selection.index === index) return `in`
		return selection.previous === index ? `out` : `idle`
	}
	return (
		<pivot-view
			class={css.class}
			data-direction={getSelection().direction}
			data-locked={props.locked ? `` : undefined}
			data-settled={
				getSelection().index === getSelection().previous ? `` : undefined
			}
			ref={(element) => {
				if (element === view) return
				dragged?.dispose()
				view = element
				dragged = element === null ? undefined : drag(element, dragging())
			}}
		>
			<header>
				<small>{props.title}</small>
				<header-strip
					ref={(element) => {
						strip = element
					}}
				>
					<span
						aria-hidden="true"
						ref={(element) => {
							mirror = element
						}}
					/>
					<nav
						role="tablist"
						ref={(element) => {
							tablist = element
						}}
						onKeyDown={(event) => {
							if (event.key !== `ArrowRight` && event.key !== `ArrowLeft`)
								return
							if (props.items.length < 2 || props.locked) return
							event.preventDefault()
							const index = turn(event.key === `ArrowRight` ? 1 : -1)
							const tab = tablist?.children[index]
							// The headers are moved into place, not scrolled to.
							if (tab instanceof HTMLElement) tab.focus({ preventScroll: true })
						}}
					>
						{props.items.map((item, index) => (
							<button
								key={index}
								type="button"
								role="tab"
								aria-selected={getSelection().index === index}
								tabIndex={getSelection().index === index ? 0 : -1}
								disabled={props.locked && getSelection().index !== index}
								onClick={() => {
									if (!props.locked) setSelection(pivotTo(index))
								}}
							>
								{item.header}
							</button>
						))}
					</nav>
				</header-strip>
			</header>
			<main>
				{props.items.map(({ view: View }, index) => (
					<section
						key={index}
						role="tabpanel"
						data-state={stateOf(index)}
						inert={stateOf(index) !== `in`}
					>
						<View />
					</section>
				))}
			</main>
		</pivot-view>
	)
}
