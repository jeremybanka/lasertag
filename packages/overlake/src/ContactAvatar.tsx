import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import type { AccentHue } from "./colorclock.ts"
import css from "./ContactAvatar.module.css"

const graphemes = new Intl.Segmenter(undefined, { granularity: `grapheme` })

function firstLetter(word: string): string {
	for (const { segment } of graphemes.segment(word)) return segment
	return ``
}

function initials(name: string): string {
	return name
		.split(/\s+/u)
		.filter(Boolean)
		.slice(0, 2)
		.map(firstLetter)
		.join(``)
}

/**
 * A person, as a square. It shows their picture, or their initials on the
 * accent color when there is none. Faces are never cropped to circles here.
 */
export function ContactAvatar(
	props: ForwardableProps<{
		name: string
		image?: string
		size?: `small` | `medium` | `large`
		hue?: AccentHue
	}>,
): SpaElement {
	return (
		<contact-avatar
			class={css.class}
			data-size={props.size ?? `small`}
			data-accent={props.hue}
		>
			{props.image ? (
				<img src={props.image} alt={props.name} />
			) : (
				<b role="img" aria-label={props.name}>
					{initials(props.name)}
				</b>
			)}
		</contact-avatar>
	)
}
