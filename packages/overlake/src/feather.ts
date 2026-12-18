import {
	exponentialEaseIn,
	exponentialEaseOut,
	tokenMilliseconds,
} from "./easing.ts"

/**
 * A feathered turnstile: instead of the page swinging as one sheet, its parts
 * swing one after another, top to bottom.
 *
 * The parts are the children of every `FeatherGroup` on the page, taken in
 * group order and then in document order. Only parts that are on screen take a
 * turn, so a long list costs no more time than the rows you can see. Each part
 * hinges a fifth of its own width to its left, and all of them share one
 * vanishing point at the middle of the view. Parts leaving stay until their
 * turn and vanish as it ends; parts arriving stay hidden until their turn
 * begins.
 *
 * Going forward, the part that was pressed leaves last. It simply takes the
 * last turn, and lingers no longer than any other part.
 *
 * The script sets each part's pose itself, once a frame, rather than handing
 * the browser a set of animations to run. Mobile Safari left parts stuck
 * part of the way through when it ran them. For the same reason a hidden part
 * is both invisible and fully transparent, and every part keeps a layer of
 * its own from the first frame to the last.
 *
 * Durations, delays and angles are read from the tokens in
 * `tokens/motion.css`, so the reduced-motion override there applies here as
 * well. The curves are exponential eases with an exponent of 6, computed
 * exactly rather than read from the tokens' approximations.
 */
const TURNS = {
	forward: {
		out: {
			angle: `--turnstile-forward-out-angle`,
			step: `--feather-exit-delay`,
		},
		in: {
			angle: `--turnstile-forward-in-angle`,
			step: `--feather-enter-delay`,
		},
	},
	// Going back, the angles and the delays both trade places.
	backward: {
		out: {
			angle: `--turnstile-backward-out-angle`,
			step: `--feather-enter-delay`,
		},
		in: {
			angle: `--turnstile-backward-in-angle`,
			step: `--feather-exit-delay`,
		},
	},
} as const

const EASE_OUT = exponentialEaseOut(6)
const EASE_IN = exponentialEaseIn(6)

/**
 * The hinge is a fifth of the part's width beyond its left edge: 70% of its
 * width to the left of its middle. The angle tokens turn the other way to
 * CSS's `rotateY`, so the angle is negated, as the stylesheet does.
 */
function turned(degrees: number): string {
	return `perspective(var(--perspective)) translateX(-70%) rotateY(${(-degrees).toFixed(3)}deg) translateX(70%)`
}

function degrees(style: CSSStyleDeclaration, token: string): number {
	const amount = Number.parseFloat(style.getPropertyValue(token))
	return Number.isNaN(amount) ? 0 : amount
}

/** The inline styles the script borrows, and gives back as it found them. */
const BORROWED = [
	`transform`,
	`transform-origin`,
	`visibility`,
	`opacity`,
	`will-change`,
] as const
type Borrowed = (typeof BORROWED)[number]
type Lent = Record<Borrowed, string>

function borrow(element: HTMLElement): Lent {
	const lent = {} as Lent
	for (const property of BORROWED) {
		lent[property] = element.style.getPropertyValue(property)
	}
	return lent
}

function give(
	element: HTMLElement,
	lent: Lent,
	properties: readonly Borrowed[],
): void {
	for (const property of properties) {
		element.style.setProperty(property, lent[property])
	}
}

function hide(element: HTMLElement): void {
	element.style.setProperty(`visibility`, `hidden`)
	element.style.setProperty(`opacity`, `0`)
}

type Part = { element: HTMLElement; origin: string }

function partsOf(page: Element | null, view: DOMRect): Part[] {
	if (page === null) return []
	const groups = [...page.querySelectorAll<HTMLElement>(`[data-feather]`)]
	groups.sort(
		(a, b) => Number(a.dataset[`feather`]) - Number(b.dataset[`feather`]),
	)
	const middle = view.top + view.height / 2
	const parts: Part[] = []
	for (const group of groups) {
		for (const element of group.children) {
			if (!(element instanceof HTMLElement)) continue
			const box = element.getBoundingClientRect()
			if (box.width === 0 || box.height === 0) continue
			if (box.bottom <= view.top || box.top >= view.bottom) continue
			if (box.right <= view.left || box.left >= view.right) continue
			parts.push({ element, origin: `50% ${middle - box.top}px` })
		}
	}
	return parts
}

type Turn = {
	element: HTMLElement
	lent: Lent
	leaving: boolean
	/** The angle it turns through, away from flat. */
	angle: number
	begin: number
	duration: number
	phase: `waiting` | `turning` | `done`
}

/**
 * Play a feathered turnstile from the `leaving` page to the `arriving` page of
 * `view`. Either may be null. `pressed` is the element whose press caused the
 * move, if one did. `arrived` is called once the last part has stopped, and
 * not at all if the turn is ended early. Returns a function that ends it at
 * once and puts every part back as it was.
 */
export function featherTurnstile(
	view: HTMLElement,
	leaving: HTMLElement | null,
	arriving: HTMLElement | null,
	direction: `backward` | `forward`,
	pressed: Element | null = null,
	arrived?: () => void,
): () => void {
	const style = getComputedStyle(view)
	const turn = TURNS[direction]
	const enter = tokenMilliseconds(style, `--duration-enter`)
	const exit = tokenMilliseconds(style, `--duration-exit`)
	const outStep = tokenMilliseconds(style, turn.out.step)
	const inStep = tokenMilliseconds(style, turn.in.step)
	const outAngle = degrees(style, turn.out.angle)
	const inAngle = degrees(style, turn.in.angle)

	// Measure everything before changing anything.
	const frame = view.getBoundingClientRect()
	const outgoing = partsOf(leaving, frame)
	const incoming = partsOf(arriving, frame)
	if (direction === `forward` && pressed !== null) {
		const held = outgoing.findIndex((part) => part.element.contains(pressed))
		if (held !== -1) outgoing.push(...outgoing.splice(held, 1))
	}

	// The arriving page waits for the last part of the leaving page.
	const wait = outgoing.length > 0 ? outStep * (outgoing.length - 1) + exit : 0
	const pages = [leaving, arriving]
		.filter((page) => page !== null)
		.map((page) => ({ element: page, lent: borrow(page) }))

	const turns: Turn[] = []
	outgoing.forEach(({ element, origin }, index) => {
		const lent = borrow(element)
		element.style.setProperty(`will-change`, `transform`)
		element.style.setProperty(`transform-origin`, origin)
		element.style.setProperty(`transform`, turned(0))
		turns.push({
			element,
			lent,
			leaving: true,
			angle: outAngle,
			begin: outStep * index,
			duration: exit,
			phase: `waiting`,
		})
	})
	incoming.forEach(({ element, origin }, index) => {
		const lent = borrow(element)
		element.style.setProperty(`will-change`, `transform`)
		element.style.setProperty(`transform-origin`, origin)
		element.style.setProperty(`transform`, turned(inAngle))
		hide(element)
		turns.push({
			element,
			lent,
			leaving: false,
			angle: inAngle,
			begin: wait + inStep * index,
			duration: enter,
			phase: `waiting`,
		})
	})
	if (arriving !== null && wait > 0) hide(arriving)

	const total = turns.reduce(
		(latest, { begin, duration }) => Math.max(latest, begin + duration),
		wait,
	)
	const start = performance.now()
	let waiting = true
	let request = 0

	const step = (now: number): void => {
		const elapsed = now - start
		for (const part of turns) {
			if (part.phase === `done` || elapsed < part.begin) continue
			const { element, lent } = part
			const progress =
				part.duration > 0 ? (elapsed - part.begin) / part.duration : 1
			if (progress >= 1) {
				part.phase = `done`
				if (part.leaving) hide(element)
				else give(element, lent, [`visibility`, `opacity`])
				give(element, lent, [`transform`, `transform-origin`])
				continue
			}
			if (part.phase === `waiting`) {
				part.phase = `turning`
				if (!part.leaving) give(element, lent, [`visibility`, `opacity`])
			}
			const away = part.leaving ? EASE_IN(progress) : 1 - EASE_OUT(progress)
			element.style.setProperty(`transform`, turned(part.angle * away))
		}
		if (waiting && elapsed >= wait) {
			waiting = false
			if (leaving !== null) hide(leaving)
			const lent = pages.find((page) => page.element === arriving)?.lent
			if (arriving !== null && lent !== undefined) {
				give(arriving, lent, [`visibility`, `opacity`])
			}
		}
		if (elapsed < total) {
			request = requestAnimationFrame(step)
			return
		}
		// Nothing is moving any more, so nothing needs a layer of its own.
		for (const { element, lent } of turns) give(element, lent, [`will-change`])
		arrived?.()
	}
	step(start)

	return () => {
		cancelAnimationFrame(request)
		for (const { element, lent } of turns) give(element, lent, BORROWED)
		for (const { element, lent } of pages) give(element, lent, BORROWED)
	}
}
