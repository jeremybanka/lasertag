import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import type { IconName } from "./icons.ts"
import { MetroIcon } from "./MetroIcon.tsx"
import { NoiseGrain } from "./NoiseGrain.tsx"
import { textLengthAtoms } from "./state/disclosure.ts"
import css from "./TextBox.module.css"

/** A glyph at the end of a text box that does something with its text. */
export type TextBoxAction = {
	icon: IconName
	label: string
	onClick: (value: string) => void
}

/**
 * A text field. On the dark ground it is a pale slab with dark type, and it
 * turns fully white with an accent border while it has focus. `multiline`
 * makes it a text area.
 *
 * Under it, `description` says what goes in it and `invalid` says what is
 * wrong with what went in, in its place. With `maxLength`, a count of the
 * characters against the limit shows at the right while it has focus, as
 * the phone's text box does. `action` puts a glyph at its end, such as a search or a send, which
 * is handed the text.
 *
 * `defaultValue` says what the field starts with and then leaves it to the
 * person. `value` makes it yours to drive: it keeps what `value` says, so
 * keep the text in an atom and update it from `onInput`.
 */
export function TextBox(
	props: ForwardableProps<{
		header?: string
		name?: string
		type?: `text` | `password` | `email` | `search` | `number` | `tel` | `url`
		value?: string
		defaultValue?: string
		placeholder?: string
		multiline?: boolean
		disabled?: boolean
		description?: string
		invalid?: string
		maxLength?: number
		action?: TextBoxAction
		onInput?: (value: string) => void
	}>,
): SpaElement {
	const key = useId()
	const getLength = useGetter(textLengthAtoms, key)
	const setLength = useSetter(textLengthAtoms, key)
	const dispose = useDisposal()
	onCleanup(() => {
		dispose(textLengthAtoms, key)
	})
	setLength((props.value ?? props.defaultValue ?? ``).length)
	let field: HTMLInputElement | HTMLTextAreaElement | null = null

	const input = (value: string): void => {
		setLength(value.length)
		props.onInput?.(value)
	}
	const counted = (): boolean => props.maxLength !== undefined
	const noted = (): boolean =>
		Boolean(props.invalid ?? props.description) || counted()

	return (
		<text-box
			class={css.class}
			data-invalid={props.invalid ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
			data-action={props.action ? `` : undefined}
		>
			<label>
				{props.header ? <span>{props.header}</span> : null}
				<text-field>
					<NoiseGrain />
					{props.multiline ? (
						<textarea
							name={props.name}
							value={props.value}
							defaultValue={props.defaultValue}
							placeholder={props.placeholder}
							disabled={props.disabled}
							maxLength={props.maxLength}
							aria-invalid={props.invalid ? `true` : undefined}
							rows={4}
							ref={(element) => {
								field = element
							}}
							onInput={(event) => {
								input(event.currentTarget.value)
							}}
						/>
					) : (
						<input
							type={props.type ?? `text`}
							spellcheck={props.type === `search` ? false : undefined}
							name={props.name}
							value={props.value}
							defaultValue={props.defaultValue}
							placeholder={props.placeholder}
							disabled={props.disabled}
							maxLength={props.maxLength}
							aria-invalid={props.invalid ? `true` : undefined}
							ref={(element) => {
								field = element
							}}
							onInput={(event) => {
								input(event.currentTarget.value)
							}}
							onKeyDown={(event) => {
								if (event.key === `Enter` && props.action) {
									event.preventDefault()
									props.action.onClick(event.currentTarget.value)
								}
							}}
						/>
					)}
					{props.action ? (
						<button
							type="button"
							aria-label={props.action.label}
							title={props.action.label}
							disabled={props.disabled}
							onClick={() => {
								props.action?.onClick(field?.value ?? ``)
							}}
						>
							<MetroIcon name={props.action.icon} />
						</button>
					) : null}
				</text-field>
			</label>
			{noted() ? (
				<text-notes>
					{props.invalid ? (
						<small role="alert">{props.invalid}</small>
					) : props.description ? (
						<small>{props.description}</small>
					) : null}
					{counted() ? (
						<output aria-live="off">
							{getLength()}/{props.maxLength}
						</output>
					) : null}
				</text-notes>
			) : null}
		</text-box>
	)
}
