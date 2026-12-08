/**
 * Things laid over the page, and how they are put away.
 *
 * Open layers form one stack, and only the top one is asked to close. Every
 * request comes through `onDismiss` with its reason; the layer closes only if
 * the component sets `open` to false, so a component can refuse.
 *
 * - On the phone the back button closes what is on top. Where the browser
 *   has `CloseWatcher` (Android's back gesture reaches it), each layer gets
 *   one; elsewhere Escape stands in for the back button. Either way the
 *   reason is `back`. A press outside counts only once it is a click, so a
 *   finger that starts outside and scrolls closes nothing.
 * - On the desk Escape closes what is on top, and a press outside closes it
 *   at once, on the press.
 *
 * A modal layer that is a `<dialog>` is the browser's to isolate; one that is
 * not makes everything else on the page inert. Either way the page behind
 * does not scroll.
 */
import { keyOf } from "./keys.ts"
import type { Binding, Surface } from "./surface.ts"

export type DismissReason = `back` | `escape` | `focus-out` | `outside-press`

export type LayerOptions = {
	open: boolean
	surface: Surface
	/** Asked to close. Set `open` to false to agree. */
	onDismiss: (reason: DismissReason, event: Event) => void
	/** Whether a press outside asks it to close. True by default. */
	outsidePress?: boolean
	/** Whether the keys going somewhere outside it ask it to close. */
	focusOut?: boolean
	/** Whether the page behind is shut out while it is open. */
	modal?: boolean
	/** Elements outside it that count as inside, such as its trigger. */
	inside?: () => readonly (Element | null | undefined)[]
}

type CloseWatcherLike = {
	onclose: ((event: Event) => void) | null
	destroy(): void
}

type Entry = {
	element: HTMLElement
	options: LayerOptions
	/** When it was laid, on the clock events are stamped with. */
	since: number
	pressedOutside: boolean
	release: (() => void) | undefined
	watcher: CloseWatcherLike | undefined
}

const stack: Entry[] = []

function top(): Entry | undefined {
	return stack.at(-1)
}

function isDialog(element: Element): element is HTMLDialogElement {
	return element instanceof HTMLDialogElement
}

/** The back button on the phone, Escape on the desk. */
function closeReason(entry: Entry): DismissReason {
	return entry.options.surface === `phone` ? `back` : `escape`
}

function isOutside(entry: Entry, event: Event): boolean {
	const target = event.target
	if (!(target instanceof Node)) return false
	const { element } = entry
	// A modal dialog's backdrop is the dialog itself, outside its box.
	if (isDialog(element) && target === element && event instanceof MouseEvent) {
		const box = element.getBoundingClientRect()
		return (
			event.clientX < box.left ||
			event.clientX > box.right ||
			event.clientY < box.top ||
			event.clientY > box.bottom
		)
	}
	if (element.contains(target)) return false
	for (const branch of entry.options.inside?.() ?? []) {
		if (branch?.contains(target) === true) return false
	}
	return true
}

function keydown(event: KeyboardEvent): void {
	const entry = top()
	if (entry === undefined || keyOf(event) !== `Escape`) return
	// A dialog hears Escape as its own cancel; a watcher hears it itself.
	if (isDialog(entry.element) || entry.watcher !== undefined) return
	event.preventDefault()
	entry.options.onDismiss(closeReason(entry), event)
}

function pointerdown(event: PointerEvent): void {
	const entry = top()
	if (entry === undefined) return
	// The press that laid it began before it was there: it is not outside it.
	if (event.timeStamp < entry.since) return
	if (entry.options.outsidePress === false) return
	if (event.pointerType === `mouse` && event.button !== 0) return
	entry.pressedOutside = isOutside(entry, event)
	if (!entry.pressedOutside || entry.options.surface === `phone`) return
	entry.options.onDismiss(`outside-press`, event)
}

function click(event: MouseEvent): void {
	const entry = top()
	if (entry === undefined || entry.options.surface !== `phone`) return
	const began = entry.pressedOutside
	entry.pressedOutside = false
	if (began && isOutside(entry, event)) {
		entry.options.onDismiss(`outside-press`, event)
	}
}

function focusin(event: FocusEvent): void {
	const entry = top()
	if (entry?.options.focusOut !== true) return
	if (isOutside(entry, event)) entry.options.onDismiss(`focus-out`, event)
}

function listen(on: boolean): void {
	if (on) {
		document.addEventListener(`keydown`, keydown, true)
		document.addEventListener(`pointerdown`, pointerdown, true)
		document.addEventListener(`click`, click, true)
		document.addEventListener(`focusin`, focusin, true)
		return
	}
	document.removeEventListener(`keydown`, keydown, true)
	document.removeEventListener(`pointerdown`, pointerdown, true)
	document.removeEventListener(`click`, click, true)
	document.removeEventListener(`focusin`, focusin, true)
}

/** Bring a `CloseWatcher` for the phone's back button, where there is one. */
function watch(entry: Entry): void {
	const Watcher = (globalThis as { CloseWatcher?: new () => CloseWatcherLike })
		.CloseWatcher
	if (Watcher === undefined || entry.options.surface !== `phone`) return
	if (isDialog(entry.element)) return
	let watcher: CloseWatcherLike
	try {
		watcher = new Watcher()
	} catch {
		return
	}
	entry.watcher = watcher
	watcher.onclose = (event) => {
		entry.watcher = undefined
		entry.options.onDismiss(`back`, event)
		// Refused: the next press of back must still find it.
		queueMicrotask(() => {
			if (stack.includes(entry) && entry.watcher === undefined) watch(entry)
		})
	}
}

function push(entry: Entry): void {
	if (stack.length === 0) listen(true)
	stack.push(entry)
	entry.since = performance.now()
	const releases: (() => void)[] = []
	if (entry.options.modal === true) {
		releases.push(lockScroll())
		if (!isDialog(entry.element)) releases.push(isolate(entry.element))
	}
	entry.release = () => {
		for (const release of releases.reverse()) release()
	}
	watch(entry)
}

function pull(entry: Entry): void {
	const at = stack.indexOf(entry)
	if (at === -1) return
	stack.splice(at, 1)
	entry.pressedOutside = false
	entry.release?.()
	entry.release = undefined
	const watcher = entry.watcher
	entry.watcher = undefined
	if (watcher !== undefined) {
		watcher.onclose = null
		watcher.destroy()
	}
	if (stack.length === 0) listen(false)
}

/**
 * Lay `element` over the page while `open`. A `<dialog>` is opened and
 * closed by its component, with `showModal()` for a modal one; this hears
 * its `cancel`, and its `close` when the browser closes it regardless.
 */
export function layer(
	element: HTMLElement,
	initial: LayerOptions,
): Binding<LayerOptions> {
	const entry: Entry = {
		element,
		options: initial,
		since: Infinity,
		pressedOutside: false,
		release: undefined,
		watcher: undefined,
	}
	const cancel = (event: Event): void => {
		if (!stack.includes(entry)) return
		event.preventDefault()
		entry.options.onDismiss(closeReason(entry), event)
	}
	const close = (event: Event): void => {
		if (stack.includes(entry))
			entry.options.onDismiss(closeReason(entry), event)
	}
	if (isDialog(element)) {
		element.addEventListener(`cancel`, cancel)
		element.addEventListener(`close`, close)
	}
	if (initial.open) push(entry)
	return {
		update(next) {
			const was = entry.options
			entry.options = next
			if (next.open && !stack.includes(entry)) push(entry)
			else if (!next.open) pull(entry)
			else if (was.modal !== next.modal || was.surface !== next.surface) {
				pull(entry)
				push(entry)
			}
		},
		dispose() {
			pull(entry)
			element.removeEventListener(`cancel`, cancel)
			element.removeEventListener(`close`, close)
		},
	}
}

/** How many open layers have made each element inert. */
const inertCounts = new Map<Element, number>()

const LEFT_ALONE = `script, style, link, template, meta, [aria-live], dialog[open]`

/**
 * Make everything on the page inert except `element` and what holds it,
 * until the returned function is called: to the pointer, to the keys and to
 * assistive technology. Elements added beside it meanwhile are made inert
 * too. Live regions are left alone, and so is what was inert already.
 */
export function isolate(element: Element): () => void {
	const touched: Element[] = []
	const observers: MutationObserver[] = []
	const shut = (other: Element): void => {
		if (other.matches(LEFT_ALONE)) return
		const count = inertCounts.get(other)
		if (count === undefined) {
			if (other.hasAttribute(`inert`)) return
			other.setAttribute(`inert`, ``)
			inertCounts.set(other, 1)
		} else inertCounts.set(other, count + 1)
		touched.push(other)
	}
	let node = element
	while (node.parentElement !== null && node !== document.body) {
		const parent = node.parentElement
		const kept = node
		for (const sibling of parent.children) if (sibling !== kept) shut(sibling)
		const observer = new MutationObserver((records) => {
			for (const record of records) {
				for (const added of record.addedNodes) {
					if (added instanceof Element && added !== kept) shut(added)
				}
			}
		})
		observer.observe(parent, { childList: true })
		observers.push(observer)
		node = parent
	}
	return () => {
		for (const observer of observers) observer.disconnect()
		for (const other of touched) {
			const count = inertCounts.get(other) ?? 1
			if (count > 1) inertCounts.set(other, count - 1)
			else {
				inertCounts.delete(other)
				other.removeAttribute(`inert`)
			}
		}
	}
}

let scrollLocks = 0
let unlockScroll: (() => void) | undefined

/**
 * Keep the page from scrolling until the returned function is called. A
 * scrollbar's gutter is kept, so nothing shifts sideways. Locks nest.
 */
export function lockScroll(): () => void {
	if (scrollLocks++ === 0) {
		const root = document.documentElement
		const overflow = root.style.overflow
		const gutter = root.style.scrollbarGutter
		const scrollbar = window.innerWidth - root.clientWidth
		root.style.overflow = `hidden`
		if (scrollbar > 0) root.style.scrollbarGutter = `stable`
		unlockScroll = () => {
			root.style.overflow = overflow
			root.style.scrollbarGutter = gutter
		}
	}
	let released = false
	return () => {
		if (released) return
		released = true
		if (--scrollLocks === 0) unlockScroll?.()
	}
}
