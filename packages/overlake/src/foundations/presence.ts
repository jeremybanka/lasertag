/**
 * Letting an overlay finish leaving before it is put away.
 *
 * Overlays stay mounted and close: the component sets `data-state="closed"`,
 * its stylesheet plays the storyboard, and only once every animation and
 * transition on it and inside it has finished is it hidden or its dialog
 * closed. Reduced motion has one path, the duration tokens, and a hidden
 * page does not wait.
 *
 * - On the phone the storyboards are the toolkit's: a swivel, a turnstile.
 * - On the desk, motion is sized to the input: `trackInput` (`modality.ts`)
 *   writes `data-input`, and a desk's stylesheet shortens what a keystroke
 *   started by `DESK_MOTION`, as the desk's plane does. Rows arrive
 *   together, not one after another. `settled` waits for whatever ran.
 */
import type { Binding } from "./surface.ts"

/** Whether the person has asked for less motion. */
export function prefersReducedMotion(): boolean {
	return (
		typeof matchMedia === `function` &&
		matchMedia(`(prefers-reduced-motion: reduce)`).matches
	)
}

/** How long anything is waited for, in case an animation never ends. */
const PATIENCE = 4000

function running(animation: Animation): boolean {
	if (animation.playState !== `running` && !animation.pending) return false
	const end = animation.effect?.getComputedTiming().endTime
	// An endless animation, such as a spinner inside, is not an exit.
	return typeof end === `number` && Number.isFinite(end)
}

/**
 * Resolves once every finite animation and transition on `element` (and,
 * with `subtree`, inside it) has finished or been cancelled. It looks again
 * after each round, since a cancelled animation may have been replaced by
 * another. Resolves at once under reduced motion or on a hidden page.
 */
export async function settled(
	element: Element,
	options: { subtree?: boolean } = {},
): Promise<void> {
	if (prefersReducedMotion() || document.hidden) return
	if (typeof element.getAnimations !== `function`) return
	const subtree = options.subtree ?? true
	const until = performance.now() + PATIENCE
	for (;;) {
		const now = element.getAnimations({ subtree }).filter(running)
		if (now.length === 0 || performance.now() > until) return
		await Promise.race([
			Promise.allSettled(now.map((animation) => animation.finished)),
			new Promise((resolve) => setTimeout(resolve, until - performance.now())),
		])
	}
}

export type PresenceOptions = {
	open: boolean
	/** Everything has finished leaving: hide it, or close its dialog. */
	onExited?: () => void
	/** Everything has finished arriving. */
	onEntered?: () => void
}

/**
 * Follow `element` in and out. Call `update` after the component has written
 * its new `data-state`, from `onCommit`, so the stylesheet has started the
 * storyboard. Opening again before an exit finishes cancels the exit.
 */
export function presence(
	element: Element,
	initial: PresenceOptions,
): Binding<PresenceOptions> {
	let options = initial
	let open = initial.open
	let generation = 0
	const follow = (): void => {
		const mine = ++generation
		const opening = open
		void settled(element).then(() => {
			if (mine !== generation) return
			if (opening) options.onEntered?.()
			else options.onExited?.()
		})
	}
	return {
		update(next) {
			options = next
			if (next.open === open) return
			open = next.open
			follow()
		},
		dispose() {
			generation++
		},
	}
}
