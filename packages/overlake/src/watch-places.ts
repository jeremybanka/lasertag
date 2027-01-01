/**
 * Says when any of some elements moves, changes size, or comes near the
 * screen, and costs nothing while none of them do. The browser does the
 * looking, and only when it draws the page for some other reason.
 */
export function watchPlaces(moved: () => void): {
	watch: (elements: readonly Element[]) => void
	stop: () => void
} {
	const guards: IntersectionObserver[] = []
	/** An observer first says how things are. That is not yet news. */
	let seen = new WeakMap<object, WeakSet<Element>>()
	const news = (
		from: object,
		entries: readonly { target: Element }[],
	): void => {
		const known = seen.get(from) ?? new WeakSet()
		seen.set(from, known)
		let first = true
		for (const { target } of entries) {
			if (known.has(target)) first = false
			else known.add(target)
		}
		if (!first) moved()
	}
	const sizes = new ResizeObserver((entries, from) => news(from, entries))
	// Those that are out of sight are waited for a little way outside it.
	const near = new IntersectionObserver(
		(entries, from) => news(from, entries),
		{
			root: document,
			rootMargin: "50%",
		},
	)
	const away = (): void => {
		for (const guard of guards.splice(0)) guard.disconnect()
	}
	const all = (): void => {
		away()
		sizes.disconnect()
		near.disconnect()
		seen = new WeakMap()
	}

	/**
	 * A frame is laid exactly round an element, as a part of the screen. If the
	 * element leaves it, however little, less of it is inside than there was.
	 */
	function guard(element: Element): void {
		const r = element.getBoundingClientRect()
		if (
			!r.width ||
			!r.height ||
			r.bottom <= 0 ||
			r.right <= 0 ||
			r.top >= innerHeight ||
			r.left >= innerWidth
		)
			return
		const { clientWidth, clientHeight } = document.documentElement
		const inset = [
			r.top,
			clientWidth - r.right,
			clientHeight - r.bottom,
			r.left,
		].map((side) => `${-Math.floor(side)}px`)
		let share = -1
		const watcher = new IntersectionObserver(
			([entry]) => {
				if (!entry) return
				if (share < 0) share = entry.intersectionRatio
				else if (Math.abs(entry.intersectionRatio - share) > 0.0001) moved()
			},
			{
				root: document,
				rootMargin: inset.join(" "),
				threshold: Array.from({ length: 101 }, (_, i) => i / 100),
			},
		)
		watcher.observe(element)
		guards.push(watcher)
	}

	return {
		watch(elements) {
			all()
			for (const element of elements) {
				sizes.observe(element)
				near.observe(element)
				guard(element)
			}
		},
		stop: all,
	}
}
