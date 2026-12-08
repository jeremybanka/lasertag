/**
 * A control that keeps its value in an atom, taking part in a `<form>`.
 *
 * The component renders a hidden `<input>` with the field's name; this keeps
 * that input's value in step with the atom, so the form submits it, and
 * hands the reset of the form back to the component, since the browser's
 * reset knows nothing of atoms.
 *
 * The phone's pickers, rating and choices and the desk's fields work the
 * same way: a form is a form on both surfaces.
 *
 * What it does not do: constraint validation. A hidden input is barred from
 * it, so a required picker has to check itself before it submits.
 */
import type { Binding } from "./surface.ts"

export type FormValueOptions = {
	/** What the field holds now. */
	value: string
	/** The form was reset: put the atom back to what it held at first. */
	onReset?: () => void
}

/**
 * Keep `input`'s value at `value`. The first value is the input's default,
 * which the browser's reset restores; `onReset` is called after it does.
 */
export function formValue(
	input: HTMLInputElement,
	initial: FormValueOptions,
): Binding<FormValueOptions> {
	let options = initial
	input.defaultValue = initial.value
	input.value = initial.value
	const reset = (event: Event): void => {
		if (input.form === null || event.target !== input.form) return
		// The reset event comes before the reset; the atom follows after it.
		setTimeout(() => {
			options.onReset?.()
		})
	}
	document.addEventListener(`reset`, reset, true)
	return {
		update(next) {
			options = next
			if (input.value !== next.value) input.value = next.value
		},
		dispose() {
			document.removeEventListener(`reset`, reset, true)
		},
	}
}
