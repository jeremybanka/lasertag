import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./ContactAvatar.module.css"
import { SigilMark } from "./SigilMark.tsx"

/**
 * A person, as a square. It shows their picture, or the sign made from their
 * name when there is none: always the same sign for the same name. Faces are
 * never cropped to circles here, and a name is never cut down to initials.
 *
 * It is for a row or a page. On a tile a person is their picture edge to
 * edge: see `StartTile`.
 */
export function ContactAvatar(
	props: ForwardableProps<{
		name: string
		image?: string | undefined
		size?: `small` | `medium` | `large`
	}>,
): SpaElement {
	return (
		<contact-avatar
			class={css.class}
			data-size={props.size ?? `small`}
			data-sigil={props.image ? undefined : ``}
		>
			{props.image ? (
				<img src={props.image} alt={props.name} />
			) : (
				<SigilMark name={props.name} label={props.name} width="100%" />
			)}
		</contact-avatar>
	)
}
