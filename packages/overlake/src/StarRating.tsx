import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import type { DragOptions } from "./foundations/press.ts"
import { drag } from "./foundations/press.ts"
import type { Binding } from "./foundations/surface.ts"
import css from "./StarRating.module.css"
import { starRatingAtoms } from "./state/star-rating.ts"

/**
 * A rating in stars: a row of flat stars, the ones up to the rating filled with
 * the accent color and the rest grey. A touch on a star sets the rating to it,
 * and a drag along the row carries it, while a drag up or down still scrolls
 * the page; the arrow keys step it, Home clears it and End fills it. `half`
 * lets it stop on half a star. `readOnly` makes it a small picture of a rating.
 *
 * The rating is held in `starRatingAtoms` under `name`, if it has one.
 */
export function StarRating(
	props: ForwardableProps<{
		label: string
		name?: string
		count?: number
		defaultValue?: number
		value?: number
		half?: boolean
		readOnly?: boolean
		onChange?: (value: number) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getStored = useGetter(starRatingAtoms, key)
	const setStored = useSetter(starRatingAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(starRatingAtoms, key)
		})
	}
	const count = (): number => props.count ?? 5
	const step = (): number => (props.half ? 0.5 : 1)
	const rating = (): number => {
		// Read whether or not it is wanted, so that it is there to put away.
		const stored = getStored()
		return props.value ?? stored ?? props.defaultValue ?? 0
	}
	const spoken = (): string => `${rating()} of ${count()} stars`

	const rate = (next: number): void => {
		const value = Math.min(Math.max(next, 0), count())
		if (value === rating()) return
		setStored(value)
		props.onChange?.(value)
	}
	const at = (row: HTMLElement, clientX: number): number => {
		const box = row.getBoundingClientRect()
		const share = (clientX - box.left) / box.width
		return Math.ceil((share * count()) / step()) * step()
	}

	let stars: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined
	const dragging = (): DragOptions => ({
		surface: `phone`,
		axis: `x`,
		enabled: () => !props.readOnly,
		onMove: (_, event) => {
			if (stars !== null && event !== undefined) {
				rate(at(stars, event.clientX))
			}
		},
		onEnd: () => {},
	})
	onCleanup(() => {
		dragged?.dispose()
	})

	return (
		<star-rating
			ref={(element) => {
				if (element === stars) return
				dragged?.dispose()
				stars = element
				dragged = element === null ? undefined : drag(element, dragging())
			}}
			class={css.class}
			role={props.readOnly ? `img` : `slider`}
			tabIndex={props.readOnly ? undefined : 0}
			aria-label={props.readOnly ? `${props.label}: ${spoken()}` : props.label}
			aria-valuemin={props.readOnly ? undefined : 0}
			aria-valuemax={props.readOnly ? undefined : count()}
			aria-valuenow={props.readOnly ? undefined : rating()}
			aria-valuetext={props.readOnly ? undefined : spoken()}
			data-read-only={props.readOnly ? `` : undefined}
			onClick={(event) => {
				// A drag's end is no touch; `drag` keeps that click from coming.
				if (!props.readOnly) rate(at(event.currentTarget, event.clientX))
			}}
			onKeyDown={(event) => {
				if (props.readOnly) return
				const moves: Record<string, number> = {
					ArrowRight: rating() + step(),
					ArrowUp: rating() + step(),
					ArrowLeft: rating() - step(),
					ArrowDown: rating() - step(),
					Home: 0,
					End: count(),
				}
				const next = moves[event.key]
				if (next === undefined) return
				event.preventDefault()
				rate(next)
			}}
		>
			{Array.from({ length: count() }, (_, index) => (
				<span
					key={index}
					style={{
						"--fill": `${Math.min(Math.max(rating() - index, 0), 1) * 100}%`,
					}}
				/>
			))}
		</star-rating>
	)
}
