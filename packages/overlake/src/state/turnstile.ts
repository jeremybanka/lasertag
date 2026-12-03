import { atomFamily } from "atom.io"

/**
 * Where a `TurnstileView` is and how it got there. An empty `page` means the
 * view is still on its initial page.
 */
export type TurnstileNavigation = {
	page: string
	from: string
	direction: `forward` | `backward`
}

/** Navigation state for each `TurnstileView`, keyed by the view's `name`. */
export const turnstileAtoms = atomFamily<TurnstileNavigation, string>({
	key: `overlakeTurnstile`,
	default: { page: ``, from: ``, direction: `forward` },
})

/**
 * Go deeper: the current page swings out toward the viewer and `page` swings
 * in behind it. Pass the result to a `turnstileAtoms` setter.
 */
export function turnstileForward(
	page: string,
): (now: TurnstileNavigation) => TurnstileNavigation {
	return (now) =>
		now.page === page ? now : { page, from: now.page, direction: `forward` }
}

/** Go back: the same motion in reverse. */
export function turnstileBackward(
	page: string,
): (now: TurnstileNavigation) => TurnstileNavigation {
	return (now) =>
		now.page === page ? now : { page, from: now.page, direction: `backward` }
}
