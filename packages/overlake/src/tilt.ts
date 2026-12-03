/**
 * The Windows Phone tilt effect: a pressed control leans toward the finger.
 *
 * This follows the toolkit's `TiltEffect.cs`. A press at the center pushes the
 * control straight back by the maximum depression. A press toward an edge
 * trades depression for rotation, up to the maximum angle. The pose applies
 * at once on press; on release it holds for the return delay, then recovers.
 *
 * Angles and depths stay in CSS (`--tilt-max-angle`, `--tilt-max-depression`),
 * so the reduced-motion override in `motion.css` disables the effect.
 */
function pose(element: HTMLElement, clientX: number, clientY: number): void {
	const rect = element.getBoundingClientRect()
	const x = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1)
	const y = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 1)
	const xMagnitude = Math.abs(x - 0.5)
	const yMagnitude = Math.abs(y - 0.5)
	const magnitude = xMagnitude + yMagnitude
	const xShare = magnitude > 0 ? xMagnitude / magnitude : 0
	// CSS rotates the opposite way to Silverlight's PlaneProjection on both
	// axes: the pressed side must move away from the viewer.
	const rotateY = magnitude * xShare * Math.sign(x - 0.5)
	const rotateX = magnitude * (1 - xShare) * -Math.sign(y - 0.5)
	element.style.transition = `none`
	element.style.transform = [
		`perspective(var(--perspective))`,
		`rotateX(calc(var(--tilt-max-angle) * ${rotateX.toFixed(4)}))`,
		`rotateY(calc(var(--tilt-max-angle) * ${rotateY.toFixed(4)}))`,
		`translateZ(calc(var(--tilt-max-depression) * ${(magnitude - 1).toFixed(4)}))`,
	].join(` `)
}

function release(element: HTMLElement): void {
	if (!element.style.transform) return
	element.style.transition = `transform var(--tilt-return-duration) linear var(--tilt-return-delay)`
	element.style.transform = ``
}

type Press = PointerEvent & { currentTarget: HTMLElement }

/** Spread onto the element that should tilt: `<button {...tilt}>`. */
export const tilt = {
	onPointerDown(event: Press): void {
		if (event.button !== 0) return
		if (event.currentTarget.matches(`:disabled, [aria-disabled="true"]`)) return
		pose(event.currentTarget, event.clientX, event.clientY)
	},
	onPointerMove(event: Press): void {
		if (!event.currentTarget.style.transform) return
		if (event.currentTarget.style.transition !== `none`) return
		pose(event.currentTarget, event.clientX, event.clientY)
	},
	onPointerUp(event: Press): void {
		release(event.currentTarget)
	},
	onPointerLeave(event: Press): void {
		release(event.currentTarget)
	},
	onPointerCancel(event: Press): void {
		release(event.currentTarget)
	},
}
