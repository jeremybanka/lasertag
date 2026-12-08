/* cspell:ignore tabbables contenteditable */
/**
 * Where the keys go.
 *
 * - On the phone, an overlay takes the keys when it opens, to its first
 *   control and never to a link, and gives them back when it closes to
 *   whatever had them, unless the person has since put them somewhere else.
 * - On the desk the same, and two things more: the keys belong to the desk,
 *   so a press of the pointer does not carry them off to a button that is
 *   about to go away (`keepKeys`); and a question gives them back to the row
 *   it was asked about.
 */
import type { Binding } from "./surface.ts"

const FOCUSABLE = [
	`a[href]`,
	`area[href]`,
	`audio[controls]`,
	`button`,
	`iframe`,
	`input:not([type="hidden"])`,
	`select`,
	`summary`,
	`textarea`,
	`video[controls]`,
	`[contenteditable]:not([contenteditable="false"])`,
	`[tabindex]`,
].join(`, `)

function visible(element: HTMLElement): boolean {
	if (typeof element.checkVisibility === `function`) {
		return element.checkVisibility({ visibilityProperty: true })
	}
	return element.getClientRects().length > 0
}

function usable(element: HTMLElement): boolean {
	if (!element.matches(FOCUSABLE)) return false
	if (element.matches(`:disabled`)) return false
	return visible(element)
}

/**
 * The elements Tab stops at inside `container`, in document order. Positive
 * `tabindex` order is ignored on purpose, as Radix does. Inert and hidden
 * branches are skipped whole.
 */
export function tabbables(container: Element): HTMLElement[] {
	const found: HTMLElement[] = []
	const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, {
		acceptNode(node) {
			const element = node as HTMLElement
			if (element.inert || element.hidden) return NodeFilter.FILTER_REJECT
			return element.tabIndex >= 0 && usable(element)
				? NodeFilter.FILTER_ACCEPT
				: NodeFilter.FILTER_SKIP
		},
	})
	for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
		found.push(node as HTMLElement)
	}
	return found
}

/**
 * Give the keys to `container`: to the first element matching `prefer`, or
 * else to its first tabbable element that is not a link, or else its first,
 * or else the container itself. The page does not scroll to it. Returns
 * whether anything took them.
 */
export function focusFirst(
	container: HTMLElement,
	options: { prefer?: string; links?: boolean } = {},
): boolean {
	const preferred =
		options.prefer === undefined
			? null
			: container.querySelector<HTMLElement>(options.prefer)
	const stops = tabbables(container)
	const target =
		(preferred !== null && visible(preferred) ? preferred : undefined) ??
		(options.links === true
			? undefined
			: stops.find((stop) => !stop.matches(`a[href], area[href]`))) ??
		stops[0] ??
		(container.hasAttribute(`tabindex`) ? container : undefined)
	if (target === undefined) return false
	target.focus({ preventScroll: true })
	return document.activeElement === target
}

/**
 * Remember what has the keys now, and return a function that gives them
 * back. It does nothing if that element has gone or cannot take them, or if
 * the keys have since gone somewhere other than `from` or the page itself:
 * the person put them there.
 */
export function returnFocus(): (from?: Element | null) => void {
	const had = document.activeElement
	return (from) => {
		if (!(had instanceof HTMLElement) || !had.isConnected) return
		if (had.closest(`[inert]`) !== null) return
		const now = document.activeElement
		const elsewhere =
			now !== null &&
			now !== document.body &&
			now !== had &&
			!(from?.contains(now) ?? false)
		if (elsewhere) return
		had.focus({ preventScroll: true })
	}
}

export type ContainOptions = {
	/** False lets the keys out again. */
	active: boolean
	/** Tab past the last stop comes round to the first. */
	loop?: boolean
}

/**
 * Keep the keys inside `container` while it is active, for an overlay that
 * is not a modal `<dialog>` and whose page is not inert: where neither does
 * it already. A focus that leaves the window is not chased, and a focused
 * element that is removed hands the keys to the container.
 */
export function contain(
	container: HTMLElement,
	initial: ContainOptions,
): Binding<ContainOptions> {
	let options = initial
	let last: HTMLElement | null = null

	const focusin = (event: FocusEvent): void => {
		if (!options.active) return
		const target = event.target
		if (target instanceof HTMLElement && container.contains(target)) {
			last = target
			return
		}
		if (last?.isConnected === true) last.focus({ preventScroll: true })
		else focusFirst(container)
	}
	const focusout = (event: FocusEvent): void => {
		if (!options.active) return
		const next = event.relatedTarget
		// Null is the window losing focus, or a press on nothing: let it be.
		if (next === null) return
		if (next instanceof Node && container.contains(next)) return
		;(event.target as HTMLElement | null)?.focus({ preventScroll: true })
	}
	const keydown = (event: KeyboardEvent): void => {
		if (!options.active || options.loop !== true || event.key !== `Tab`) return
		const stops = tabbables(container)
		const first = stops[0]
		const final = stops.at(-1)
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault()
			final?.focus()
		} else if (!event.shiftKey && document.activeElement === final) {
			event.preventDefault()
			first?.focus()
		}
	}
	const observer = new MutationObserver(() => {
		if (!options.active) return
		if (document.activeElement !== document.body) return
		if (!focusFirst(container)) container.focus({ preventScroll: true })
	})

	document.addEventListener(`focusin`, focusin)
	container.addEventListener(`focusout`, focusout)
	container.addEventListener(`keydown`, keydown)
	observer.observe(container, { childList: true, subtree: true })

	return {
		update(next) {
			options = next
		},
		dispose() {
			document.removeEventListener(`focusin`, focusin)
			container.removeEventListener(`focusout`, focusout)
			container.removeEventListener(`keydown`, keydown)
			observer.disconnect()
		},
	}
}

export type KeepKeysOptions = {
	/**
	 * Where a press leaves the keys where they are, such as a list that
	 * belongs to a field: a selector, matched from the press upward.
	 */
	leave?: string
}

/**
 * The desk's: the keys belong to `element`. A press of the pointer inside it
 * gives them to `element` and to nothing else, so they are not carried off
 * to a button that is about to go away. A press in something typed into
 * gives them to that, as usual, and a press inside `leave` keeps them where
 * they are.
 */
export function keepKeys(
	element: HTMLElement,
	initial: KeepKeysOptions = {},
): Binding<KeepKeysOptions> {
	let options = initial
	const mousedown = (event: MouseEvent): void => {
		const target = event.target
		if (!(target instanceof Element)) return
		if (
			target.closest(
				`input, textarea, select, [contenteditable]:not([contenteditable="false"])`,
			) !== null
		) {
			return
		}
		event.preventDefault()
		if (options.leave !== undefined && target.closest(options.leave) !== null) {
			return
		}
		element.focus({ preventScroll: true })
	}
	element.addEventListener(`mousedown`, mousedown)
	return {
		update(next) {
			options = next
		},
		dispose() {
			element.removeEventListener(`mousedown`, mousedown)
		},
	}
}
