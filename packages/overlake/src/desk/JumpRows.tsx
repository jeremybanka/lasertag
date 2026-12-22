import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"
import type {} from "@atom.io/spa/floating"
import { flip, offset, shift } from "@floating-ui/dom"
import { atomFamily } from "atom.io"

import { keyOf, turn } from "../foundations/keys.ts"
import type { LayerOptions } from "../foundations/layers.ts"
import { layer } from "../foundations/layers.ts"
import type { Binding } from "../foundations/surface.ts"
import { DESK_JUMP_KEY } from "../foundations/typeahead.ts"
import { NoiseGrain } from "../NoiseGrain.tsx"
import { SkyWindow } from "../SkyWindow.tsx"
import css from "./JumpRows.module.css"

/**
 * Whether the index is out, the group it hangs from, the letter lit in it,
 * and the row the cursor was last on.
 */
type JumpListState = {
	open: boolean
	group: string
	lit: string
	cursor: string
}

const jumpListAtoms = atomFamily<JumpListState, string>({
	key: `overlakeDeskJumpList`,
	default: { open: false, group: ``, lit: ``, cursor: `` },
})

export type JumpRow = { name: string; remark?: string; struck?: boolean }
export type JumpGroup = { label: string; rows: JumpRow[] }

/** How many letters across the index is. */
const COLUMNS = 7
const LETTERS = Array.from({ length: 26 }, (_, index) =>
	String.fromCodePoint(97 + index),
)
/** How far each arrow moves the lit letter in the index. */
const WALKS: Record<string, number> = {
	ArrowLeft: -1,
	ArrowRight: 1,
	ArrowUp: -COLUMNS,
	ArrowDown: COLUMNS,
}
/** Under the letter it was asked from; over it when there is no room. */
const MIDDLEWARE = [offset(2), flip(), shift({ padding: 6 })]

/** The jump list itself: see `JumpList`, which is what lets it hang. */
export function JumpRows(
	props: ForwardableProps<{
		label: string
		groups: readonly JumpGroup[]
		onStrike?: (row: string) => void
	}>,
): SpaElement {
	const listId = useId()
	const getList = useGetter(jumpListAtoms, listId)
	const dispose = useDisposal()
	const setList = useSetter(jumpListAtoms, listId)
	let list: HTMLElement | null = null
	let scroller: HTMLElement | null = null
	let layered: Binding<LayerOptions> | undefined
	const layering = (): LayerOptions => ({
		open: getList().open,
		surface: `desk`,
		focusOut: true,
		// The keys stay on the rows while the index is out.
		inside: () => [scroller],
		onDismiss: () => {
			close()
		},
	})
	onCleanup(() => {
		layered?.dispose()
		dispose(jumpListAtoms, listId)
	})
	onCommit(
		() => getList().open,
		() => {
			layered?.update(layering())
		},
	)

	const labels = (): string[] => props.groups.map((group) => group.label)
	const has = (letter: string): boolean => labels().includes(letter)
	/** The one row Tab comes to: where the cursor was last, or the first. */
	const stop = (): string =>
		getList().cursor || (props.groups[0]?.rows[0]?.name ?? ``)
	const close = (): void => {
		setList((now) => (now.open ? { ...now, open: false } : now))
	}
	const open = (label: string): void => {
		setList((now) => ({ ...now, open: true, group: label, lit: label }))
	}
	const section = (label: string): HTMLElement | null =>
		scroller?.querySelector<HTMLElement>(`section[data-group="${label}"]`) ??
		null
	const jump = (label: string): void => {
		close()
		const group = section(label)
		if (scroller === null || group === null) return
		scroller.scrollTop = group.offsetTop
		group.querySelector<HTMLElement>(`li`)?.focus({ preventScroll: true })
	}
	const walk = (step: number): void => {
		// On to the next letter that has rows, the way the key points.
		let at = LETTERS.indexOf(getList().lit) + step
		while (at >= 0 && at < LETTERS.length && !has(LETTERS[at] ?? ``)) {
			at += step
		}
		const next = LETTERS[at]
		if (next !== undefined) setList((now) => ({ ...now, lit: next }))
	}

	return (
		<jump-rows
			class={css.class}
			data-open={getList().open ? `` : undefined}
			ref={(element) => {
				list = element
			}}
		>
			<list-scroll
				ref={(element) => {
					scroller = element
				}}
				onFocusIn={(event) => {
					const row =
						event.target instanceof HTMLElement
							? event.target.dataset[`row`]
							: undefined
					if (row === undefined || row === getList().cursor) return
					setList((now) => ({ ...now, cursor: row }))
				}}
				onKeyDown={(event) => {
					const key = keyOf(event)
					if (key === undefined) return
					const target =
						event.target instanceof HTMLElement ? event.target : null
					if (getList().open) {
						// While the index is out the letters are places, not commands.
						if (key === `Tab`) {
							close()
							return
						}
						if (key === `Enter`) jump(getList().lit)
						else if (key in WALKS) walk(WALKS[key] ?? 0)
						else if (has(key)) jump(key)
						event.preventDefault()
						return
					}
					const here = target?.closest<HTMLElement>(`section`)?.dataset[`group`]
					const row = target?.dataset[`row`]
					const way = turn(key, `desk`)
					if (key === DESK_JUMP_KEY && here !== undefined) open(here)
					else if (way !== undefined && here !== undefined) {
						const next = labels()[labels().indexOf(here) + way]
						if (next !== undefined) jump(next)
					} else if ((key === `x` || key === `Delete`) && row !== undefined) {
						props.onStrike?.(row)
					} else return
					event.preventDefault()
				}}
			>
				{props.groups.map((group) => (
					<section key={group.label} data-group={group.label}>
						<button
							type="button"
							id={`${listId}-${group.label}`}
							tabIndex={-1}
							title="jump (g)"
							aria-label={`${group.label}: jump to another letter`}
							aria-haspopup="dialog"
							onMouseDown={(event) => {
								// The keys stay with the rows.
								event.preventDefault()
							}}
							onClick={() => {
								if (getList().open && getList().group === group.label) {
									close()
									return
								}
								if (list?.contains(document.activeElement) !== true) {
									section(group.label)
										?.querySelector<HTMLElement>(`li`)
										?.focus({ preventScroll: true })
								}
								open(group.label)
							}}
						>
							{group.label}
						</button>
						<ol aria-label={group.label}>
							{group.rows.map((row) => (
								<li
									key={row.name}
									data-stop=""
									data-row={row.name}
									data-struck={row.struck ? `` : undefined}
									tabIndex={stop() === row.name ? 0 : -1}
								>
									<b>{row.name}</b>
									<span>{row.remark}</span>
								</li>
							))}
						</ol>
					</section>
				))}
			</list-scroll>
			<jump-grid
				ref={(element) => {
					if (element !== null && layered === undefined) {
						layered = layer(element, layering())
					}
				}}
				role="dialog"
				aria-label={`${props.label}: jump to a letter`}
				floating:reference={
					getList().open
						? document.getElementById(`${listId}-${getList().group}`)
						: null
				}
				floating:placement="bottom-start"
				floating:middleware={MIDDLEWARE}
				onMouseDown={(event) => {
					// Keep the focus on the row, so this is not a blur.
					event.preventDefault()
				}}
			>
				<NoiseGrain />
				<ol>
					{LETTERS.map((letter) => (
						<li
							key={letter}
							role="button"
							aria-label={letter}
							aria-disabled={!has(letter)}
							aria-current={getList().lit === letter}
							onClick={() => {
								if (has(letter)) jump(letter)
							}}
						>
							{has(letter) ? <SkyWindow depth="tile" /> : null}
							{letter}
						</li>
					))}
				</ol>
				<grid-keys>
					<span>
						<kbd>a-z</kbd>jump
					</span>
					<span>
						<kbd>esc</kbd>out
					</span>
				</grid-keys>
			</jump-grid>
		</jump-rows>
	)
}
