import {
	onCleanup,
	onCommit,
	onMount,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"
import { atomFamily } from "atom.io"

/** The rows that are drawn, by their places in the list, and how tall one is. */
type Drawn = { from: number; to: number; height: number }

const drawnAtoms = atomFamily<Drawn, string>({
	key: `rowWindow`,
	default: { from: 0, to: 60, height: 0 },
})

/** How many rows are drawn past either edge, for a scroll to run on to. */
const SPARE = 12
/** The rows that are drawn change this many at a time, not at every pixel. */
const STRIDE = 12
/** How near the top still counts as at it, in CSS pixels. */
const AT_TOP = 4

/**
 * A long list, with only the rows in view and a few either side drawn. What
 * is not drawn is stood in for by `before` and `after`, so the list scrolls as
 * though it were all there. A list of thousands costs what a list of sixty
 * does, however often it changes.
 *
 * Its rows are all one height, whatever that is: they are measured. If its
 * first child is not a row or a gap, it is the list's heading, held at the top.
 *
 * The reader keeps their place. Away from the top, the row they have reached
 * stays where it is when others go in above it, and when rows change height
 * with the window.
 */
export function rowWindow<Row extends { id: string }>(
	getRows: () => readonly Row[],
): {
	attach: (element: HTMLElement | null) => void
	/** For the list's own `onScroll`. */
	onScroll: () => void
	/** The rows to draw. */
	drawn: () => Row[]
	/** Where one of those is in the whole list, from 1. */
	placeOf: (id: string) => number
	/** How tall the space for the rows before and after those is. */
	before: () => string
	after: () => string
	atTop: () => boolean
	goToTop: () => void
	/** Bring a row into view, whether or not it is drawn, clear of the heading. */
	reveal: (id: string) => void
} {
	const key = useId()
	const getDrawn = useGetter(drawnAtoms, key)
	const setDrawn = useSetter(drawnAtoms, key)
	const dispose = useDisposal()
	let list: HTMLElement | null = null
	let sizes: ResizeObserver | undefined
	/** The row at the top of the view, and how much of it is above. */
	let reader: { id: string; past: number } | undefined

	const range = (): Drawn => {
		const { from, to, height } = getDrawn()
		const count = getRows().length
		const start = Math.max(0, Math.min(from, count - (to - from)))
		return { from: start, to: Math.min(count, start + to - from), height }
	}
	const atTop = (): boolean => (list?.scrollTop ?? 0) < AT_TOP
	/** How far down the list a row is, under the heading. */
	const heightOfRow = (): number =>
		list?.querySelector(`[data-id]`)?.getBoundingClientRect().height ?? 0
	const heightOfHead = (): number => {
		const head = list?.firstElementChild
		return head instanceof HTMLElement &&
			head.dataset[`id`] === undefined &&
			head.localName !== `list-gap`
			? head.getBoundingClientRect().height
			: 0
	}

	/** Draw the rows that are in view now. */
	const draw = (): void => {
		if (list === null || list.clientHeight === 0) return
		const height = heightOfRow() || getDrawn().height
		if (height === 0) return
		const first = Math.floor(list.scrollTop / height)
		const from = Math.max(0, Math.floor((first - SPARE) / STRIDE) * STRIDE)
		const inView = Math.ceil(list.clientHeight / height)
		const most = Math.ceil((inView + SPARE * 2) / STRIDE + 1) * STRIDE
		setDrawn((now) =>
			now.from === from && now.to === from + most && now.height === height
				? now
				: { from, to: from + most, height },
		)
	}
	const onScroll = (): void => {
		const known = getDrawn().height
		const measured = heightOfRow()
		// Rows that have changed height are the window's doing, not the reader's:
		// a list cut short scrolls by itself, and the reader is put back.
		if (known > 0 && measured > 0 && measured !== known) {
			keepPlace()
			return
		}
		draw()
		const { height } = getDrawn()
		if (list === null || height === 0 || atTop()) {
			reader = undefined
			return
		}
		const at = list.scrollTop / height
		const row = getRows()[Math.floor(at)]
		reader = row && { id: row.id, past: at - Math.floor(at) }
	}
	/** Put the reader's row back where it was. */
	const keepPlace = (): void => {
		const place = reader
		if (list !== null && place !== undefined) {
			const at = getRows().findIndex((row) => row.id === place.id)
			const height = heightOfRow() || getDrawn().height
			if (at !== -1 && height > 0) list.scrollTop = (at + place.past) * height
		}
		draw()
	}

	onMount(draw)
	onCommit(getRows, keepPlace)
	onCleanup(() => {
		sizes?.disconnect()
		dispose(drawnAtoms, key)
	})

	return {
		attach: (element) => {
			if (element === list) return
			sizes?.disconnect()
			list = element
			if (element === null) return
			sizes = new ResizeObserver(keepPlace)
			sizes.observe(element)
		},
		onScroll,
		drawn: () => {
			const { from, to } = range()
			return getRows().slice(from, to)
		},
		placeOf: (id) => {
			const { from, to } = range()
			const rows = getRows()
			let at = from
			while (at < to && rows[at]?.id !== id) at++
			return at + 1
		},
		before: () => `${range().from * range().height}px`,
		after: () => `${(getRows().length - range().to) * range().height}px`,
		atTop,
		goToTop: () => {
			reader = undefined
			if (list !== null) list.scrollTop = 0
			draw()
		},
		reveal: (id) => {
			const at = getRows().findIndex((row) => row.id === id)
			const height = heightOfRow() || getDrawn().height
			if (list === null || at === -1 || height === 0) return
			const top = at * height
			const room = list.clientHeight - heightOfHead()
			if (top < list.scrollTop) list.scrollTop = top
			else if (top + height > list.scrollTop + room)
				list.scrollTop = top + height - room
			onScroll()
		},
	}
}
