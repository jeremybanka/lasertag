import { tokenEasing } from "./easing.ts"

/** The whole effect, from the turn to the last line settling. */
const DURATION = 1050
/** Every line holds its offset this long, while the item itself arrives. */
const HOLD = 350
/** Then it drifts a tenth of the way in, in this long… */
const DRIFT = 420
/** …and settles the rest of the way on ExponentialEase EaseOut, exponent 5. */
const WEIGHT = 0.9

/**
 * Mark an element as line `line` of a pivot item, for the toolkit's
 * SlideInEffect: spread it on the element, as `{...slideIn(2)}`. Line 0
 * stays where it is; each line after it starts 50 pixels further out.
 * `ListRow` marks its two lines itself.
 */
export function slideIn(line: number): { "data-slide-in": string } {
	return { "data-slide-in": String(line) }
}

/**
 * The toolkit's SlideInEffect (`Effects/SlideInEffect.cs`). As a pivot item
 * arrives, every line in it marked with `slideIn` starts off to the side the
 * item is coming from, 50 pixels for each line it is down, so the lines of a
 * list come in on a slant and settle one under another.
 *
 * `PivotView` runs this on each item it turns to. It does nothing when the
 * person has asked for less motion.
 */
export function slideInLines(
	item: HTMLElement,
	direction: `forward` | `backward`,
): Animation[] {
	if (matchMedia(`(prefers-reduced-motion: reduce)`).matches) return []
	const settle = tokenEasing(
		getComputedStyle(item),
		`--ease-out-exponential-5`,
		`cubic-bezier(0.16, 1, 0.3, 1)`,
	)
	const side = direction === `forward` ? 1 : -1
	const lines = item.querySelectorAll<HTMLElement>(`[data-slide-in]`)
	return [...lines].flatMap((line) => {
		const index = Number(line.dataset[`slideIn`])
		if (!(index > 0)) return []
		const at = (share: number): string =>
			`calc(${(side * index * share).toFixed(3)} * var(--slide-in-offset)) 0`
		return [
			line.animate(
				[
					{ translate: at(1), offset: 0 },
					{ translate: at(1), offset: HOLD / DURATION },
					{ translate: at(WEIGHT), offset: DRIFT / DURATION, easing: settle },
					{ translate: `0 0`, offset: 1 },
				],
				{ duration: DURATION },
			),
		]
	})
}
