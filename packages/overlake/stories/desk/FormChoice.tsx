import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { formTextAtoms } from "./form-state.ts"
import css from "./FormChoice.module.css"

/** Left and right, under either hand or on the arrows. */
const TURNS: Record<string, -1 | 1> = {
	ArrowLeft: -1,
	h: -1,
	a: -1,
	ArrowRight: 1,
	l: 1,
	d: 1,
}

/**
 * A choice of one from a few, with every option in view. On a phone a short
 * list folds away and radio buttons stack, because there is no room; a desk
 * has the room, so nothing has to be opened to see what the choices are,
 * and one click chooses.
 *
 * This is the desk's radio buttons and its short list picker.
 */
export function FormChoice(props: {
	name: string
	label: string
	options: string[]
	/** Which is chosen, where the form does not keep it. */
	value?: string
	onChange?: (option: string) => void
}): SpaElement {
	const getKept = useGetter(formTextAtoms, props.name)
	const keep = useSetter(formTextAtoms, props.name)
	const getChoice = (): string => props.value ?? getKept()
	const setChoice = (option: string): void => {
		if (props.onChange) props.onChange(option)
		else keep(option)
	}
	return (
		<form-choice
			class={css.class}
			role="radiogroup"
			tabIndex={0}
			data-stop=""
			aria-label={props.label}
			onKeyDown={(event) => {
				const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
				const turn = TURNS[key]
				if (turn === undefined) return
				event.preventDefault()
				const at = props.options.indexOf(getChoice())
				const next = props.options[at + turn]
				if (next !== undefined) setChoice(next)
			}}
		>
			{props.options.map((option) => (
				<button
					key={option}
					type="button"
					role="radio"
					tabIndex={-1}
					aria-checked={getChoice() === option}
					onMouseDown={(event) => {
						// The group holds the focus, not the option.
						event.preventDefault()
						event.currentTarget.parentElement?.focus()
					}}
					onClick={() => {
						setChoice(option)
					}}
				>
					{option}
				</button>
			))}
		</form-choice>
	)
}
