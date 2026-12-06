/**
 * What the person last used, so behavior and motion can suit it.
 *
 * - On the phone it is the finger, a pen, a mouse or the keys. A press that
 *   is held means something only from a finger or a pen; a mouse asks with
 *   its other button.
 * - On the desk it is the keys, the pointer, or a gesture: fingers on a
 *   trackpad, or a pinch. Motion is sized to it: a keystroke gets less than
 *   a click, and a gesture is followed rather than played.
 *
 * `trackInput` writes the input to `data-input` on the element it watches,
 * so a stylesheet can size motion to it.
 */
import { isModifier } from "./keys.ts"
import type { Binding, Surface } from "./surface.ts"

export type PhoneInput = `keys` | `mouse` | `pen` | `touch`
export type DeskInput = `gesture` | `keys` | `pointer`
export type Input = DeskInput | PhoneInput

/**
 * How long motion runs for each desk input, as a share of a click's. The
 * desk's plane moves in 420ms after a click and 200ms after a key.
 */
export const DESK_MOTION: Readonly<Record<DeskInput, number>> = {
	gesture: 1,
	keys: 0.48,
	pointer: 1,
}

export type InputOptions = {
	surface: Surface
	/** Hears every change of input. */
	onChange?: (input: Input) => void
	/** Where the input is written, `data-input` by default; `false` writes nothing. */
	attribute?: string | false
}

export type InputBinding = Binding<InputOptions> & {
	/** The input last used. */
	readonly input: Input
	/**
	 * Say what was used, for what only the caller can tell apart: whether a
	 * wheel was a wheel or fingers on a trackpad, for instance.
	 */
	note(input: Input): void
}

/** What a pointer is, on each surface. */
export function pointerInput(pointerType: string, surface: Surface): Input {
	if (surface === `desk`) return `pointer`
	if (pointerType === `touch`) return `touch`
	if (pointerType === `pen`) return `pen`
	return `mouse`
}

/**
 * Watch `element` for the input used inside it. Listeners run in the
 * capture phase, so the input is known before any handler inside acts on it.
 */
export function trackInput(
	element: HTMLElement,
	initial: InputOptions,
): InputBinding {
	let options = initial
	let input: Input = options.surface === `desk` ? `pointer` : `mouse`

	const write = (): void => {
		const attribute = options.attribute ?? `data-input`
		if (attribute !== false) element.setAttribute(attribute, input)
	}
	const note = (next: Input): void => {
		if (next === input) return
		input = next
		write()
		options.onChange?.(next)
	}
	const keydown = (event: KeyboardEvent): void => {
		if (!isModifier(event.key)) note(`keys`)
	}
	const pointerdown = (event: PointerEvent): void => {
		note(pointerInput(event.pointerType, options.surface))
	}
	// Only the desk has a pointer that moves without pressing.
	const pointermove = (event: PointerEvent): void => {
		if (options.surface !== `desk` || event.pointerType !== `mouse`) return
		if (event.movementX === 0 && event.movementY === 0) return
		note(`pointer`)
	}
	// A pinch arrives as the wheel with Ctrl held.
	const wheel = (event: WheelEvent): void => {
		if (options.surface === `desk` && event.ctrlKey) note(`gesture`)
	}

	element.addEventListener(`keydown`, keydown, true)
	element.addEventListener(`pointerdown`, pointerdown, true)
	element.addEventListener(`pointermove`, pointermove, true)
	element.addEventListener(`wheel`, wheel, { capture: true, passive: true })
	write()

	return {
		get input() {
			return input
		},
		note,
		update(next) {
			options = next
			write()
		},
		dispose() {
			element.removeEventListener(`keydown`, keydown, true)
			element.removeEventListener(`pointerdown`, pointerdown, true)
			element.removeEventListener(`pointermove`, pointermove, true)
			element.removeEventListener(`wheel`, wheel, true)
		},
	}
}
