import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { atom, getState } from "atom.io"

import { HOSTS, reasonOf } from "./signal-data.ts"
import type { ErrorKind } from "./signal-picture.ts"
import { errorsSelector } from "./signal-picture.ts"
import { lookAt, signalFromAtom, signalList, SPAN } from "./signal-state.ts"
import { isFresh, minuteOf } from "./signal-time.ts"
import css from "./SignalErrors.module.css"

/** The room the lines are drawn in, and where the list has got to beside it. */
const linesAtom = atom<{
	width: number
	height: number
	row: number
	scroll: number
}>({
	key: `lines`,
	default: { width: 0, height: 0, row: 0, scroll: 0 },
})

/** The kind of error the pointer is on. */
const pointedAtom = atom<string | undefined>({
	key: `pointed`,
	default: undefined,
})

/** The latest of a kind; and after that, each time, the one before. */
function nextHit({ hits, latest }: ErrorKind): ErrorKind[`latest`] {
	const { id } = getState(signalList.cursor)
	const at = hits.findIndex((hit) => hit.id === id)
	return hits[at - 1] ?? latest
}

/** Go to the next kind of error: one not looked at, if there is any. */
export function nextError(): void {
	const kinds = getState(errorsSelector)
	const { id } = getState(signalList.cursor)
	const at = kinds.findIndex(({ hits }) => hits.some((hit) => hit.id === id))
	const next =
		kinds.find(({ unread }, n) => unread > 0 && n !== at) ??
		kinds[(at + 1) % kinds.length]
	if (next !== undefined) lookAt(next.latest)
}

/** A line home: from an error, curving over to where on the map it was. */
function HomingLine(props: {
	at: number
	d: string
	unread: boolean
	lit: boolean
}): SpaElement {
	const fresh = isFresh(props.at)
	return (
		<path
			d={props.d}
			pathLength={1}
			data-unread={props.unread ? `` : undefined}
			data-lit={props.lit ? `` : undefined}
			data-fresh={fresh ? `` : undefined}
		/>
	)
}

/**
 * The errors, a line for each kind: a service, and how it failed. They are in
 * the order each was first seen and keep their places. One that happens again
 * adds to its count and is not a line more.
 *
 * They are written in the page's ink, as the rest of the log is. The one color
 * is a small mark before a kind that has not been looked at. From the mark a
 * line curves home to where on the map the last of them was; with the pointer
 * or the cursor on a kind, to each of them.
 *
 * A press goes to the last of its kind, and another press to the one before.
 */
export function SignalErrors(): SpaElement {
	const getErrors = useGetter(errorsSelector)
	const getFrom = useGetter(signalFromAtom)
	const getLines = useGetter(linesAtom)
	const setLines = useSetter(linesAtom)
	const getPointed = useGetter(pointedAtom)
	const setPointed = useSetter(pointedAtom)
	const getCursor = useGetter(signalList.cursor)
	let lines: Element | null = null
	let list: HTMLElement | null = null

	const measure = (): void => {
		if (lines === null || list === null) return
		const { width, height } = lines.getBoundingClientRect()
		const row = list.firstElementChild?.getBoundingClientRect().height ?? 0
		setLines({ width, height, row, scroll: list.scrollTop })
	}
	const sizes = new ResizeObserver(measure)
	onCleanup(() => {
		sizes.disconnect()
	})

	const isLit = ({ kind, hits }: ErrorKind): boolean => {
		const pointed = getPointed()
		if (pointed !== undefined) return pointed === kind
		const { id } = getCursor()
		return hits.some((hit) => hit.id === id)
	}
	const homing = (): {
		key: string
		at: number
		d: string
		unread: boolean
		lit: boolean
		end: { x: number; y: number } | undefined
	}[] => {
		const { width, height, row, scroll } = getLines()
		if (row === 0) return []
		return getErrors().flatMap((each, n) => {
			const from = (n + 0.5) * row - scroll
			if (from < 0 || from > height) return []
			const lit = isLit(each)
			return (lit ? each.hits : [each.latest]).map((hit) => {
				const to = ((hit.at - getFrom()) / SPAN) * height
				const curve = `M${width} ${from}C${width * 0.4} ${from} ${width * 0.6} ${to} 0 ${to}`
				// The map is as wide as the lines are. One that is lit goes on over it.
				const x =
					-width * (1 - (HOSTS.indexOf(each.host) + 0.84) / HOSTS.length)
				return {
					key: hit.id,
					at: hit.at,
					d: lit ? `${curve}H${x}` : curve,
					unread: each.unread > 0,
					lit,
					end: lit ? { x, y: to } : undefined,
				}
			})
		})
	}

	return (
		<signal-errors class={css.class}>
			<svg
				aria-hidden="true"
				ref={(element) => {
					if (element === lines) return
					if (lines !== null) sizes.unobserve(lines)
					lines = element
					if (element !== null) sizes.observe(element)
				}}
			>
				{homing().map(({ key, end: _, ...line }) => (
					<HomingLine key={key} {...line} />
				))}
			</svg>
			<header>errors</header>
			<ol
				aria-label="Errors"
				ref={(element) => {
					list = element
				}}
				onScroll={measure}
				onPointerLeave={() => {
					setPointed(undefined)
				}}
			>
				{getErrors().map((each) => (
					<li key={each.kind}>
						<button
							type="button"
							data-content=""
							tabIndex={-1}
							data-unread={each.unread > 0 ? `` : undefined}
							data-lit={isLit(each) ? `` : undefined}
							data-fresh={isFresh(each.hits[0]!.at) ? `` : undefined}
							onPointerEnter={() => {
								setPointed(each.kind)
							}}
							onClick={() => {
								lookAt(nextHit(each))
							}}
						>
							<i />
							<span>
								<b>{each.status}</b> {each.host}
								{each.hits.length === 1 ? null : (
									<em
										key={each.hits.length}
										data-fresh={isFresh(each.latest.at) ? `` : undefined}
									>
										{`×${each.hits.length}`}
									</em>
								)}
							</span>
							<time>{minuteOf(each.latest.at)}</time>
							<small>{reasonOf(each.status)}</small>
						</button>
					</li>
				))}
			</ol>
		</signal-errors>
	)
}
