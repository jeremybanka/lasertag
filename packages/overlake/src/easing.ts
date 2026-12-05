/**
 * Silverlight's easing functions, for the few animations that script has to
 * drive. Everything else uses the same curves from `tokens/easings.css`.
 */
export type Ease = (t: number) => number

/** ExponentialEase in EaseOut mode: 1 - (e^(a(1 - t)) - 1) / (e^a - 1). */
export function exponentialEaseOut(exponent: number): Ease {
	return (t) =>
		1 - (Math.exp(exponent * (1 - t)) - 1) / (Math.exp(exponent) - 1)
}

/** ExponentialEase in EaseIn mode: (e^(at) - 1) / (e^a - 1). */
export function exponentialEaseIn(exponent: number): Ease {
	return (t) => (Math.exp(exponent * t) - 1) / (Math.exp(exponent) - 1)
}

/**
 * Run `step` once per frame with the eased progress, from 0 to 1.
 * Returns a function that stops the animation where it is.
 */
export function animate(
	duration: number,
	ease: Ease,
	step: (progress: number) => void,
	done?: () => void,
): () => void {
	const reduced = matchMedia(`(prefers-reduced-motion: reduce)`).matches
	const start = performance.now()
	let frame = 0
	const run = (now: number): void => {
		const t = reduced ? 1 : Math.min((now - start) / duration, 1)
		step(ease(t))
		if (t < 1) frame = requestAnimationFrame(run)
		else done?.()
	}
	frame = requestAnimationFrame(run)
	return () => {
		cancelAnimationFrame(frame)
	}
}

/** Read a duration token such as `--duration-enter` in milliseconds. */
export function tokenMilliseconds(
	style: CSSStyleDeclaration,
	token: string,
): number {
	const value = style.getPropertyValue(token).trim()
	const amount = Number.parseFloat(value)
	if (Number.isNaN(amount)) return 0
	return value.endsWith(`ms`) ? amount : amount * 1000
}

/**
 * Read an easing token such as `--ease-enter` for the Web Animations API,
 * or `fallback` where the browser cannot parse the token's `linear()` curve.
 */
export function tokenEasing(
	style: CSSStyleDeclaration,
	token: string,
	fallback: string,
): string {
	const value = style.getPropertyValue(token).trim()
	if (value && CSS.supports(`animation-timing-function`, value)) return value
	return fallback
}
