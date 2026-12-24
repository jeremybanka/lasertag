/** Everything here that moves is drawn on one beat, and only while it can be. */
const drawn = new Set<(now: number) => void>()
let frame = 0

const beat = (now: number): void => {
	frame = requestAnimationFrame(beat)
	for (const draw of drawn) draw(now)
}

/** Draws on every frame until it is stopped. */
export function onBeat(draw: (now: number) => void): () => void {
	drawn.add(draw)
	frame ||= requestAnimationFrame(beat)
	return () => {
		drawn.delete(draw)
		if (drawn.size > 0) return
		cancelAnimationFrame(frame)
		frame = 0
	}
}

export const isStill = (): boolean =>
	matchMedia(`(prefers-reduced-motion: reduce)`).matches
