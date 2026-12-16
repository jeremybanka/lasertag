import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./ContactAvatar.module.css"
import { SigilMark } from "./SigilMark.tsx"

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
 *
 * `fallback="sigil"` shows a sign made from their name in place of initials,
 * in ink on the page. It is always the same sign for the same name.
 */
export function ContactAvatar(
	props: ForwardableProps<{
		name: string
		image?: string
		size?: `small` | `medium` | `large`
		fallback?: `initials` | `sigil`
	}>,
): SpaElement {
	return (
		<contact-avatar
			class={css.class}
			data-size={props.size ?? `small`}
			data-sigil={!props.image && props.fallback === `sigil` ? `` : undefined}
		>
			{props.image ? (
				<img src={props.image} alt={props.name} />
			) : props.fallback === `sigil` ? (
				<SigilMark name={props.name} label={props.name} width="100%" />
			) : (
				<b role="img" aria-label={props.name}>
					{initials(props.name)}
				</b>
			)}
		</contact-avatar>
	)
}
