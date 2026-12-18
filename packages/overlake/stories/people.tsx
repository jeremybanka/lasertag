import type { SpaElement } from "@atom.io/spa"

import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { FACES, HUES } from "./pictures.ts"

/** Somebody in the stories, as a list shows them: their picture or their sign. */
export function Portrait(props: { name: string }): SpaElement {
	return (
		<ContactAvatar
			name={props.name}
			image={FACES[props.name]}
			hue={HUES[props.name]}
		/>
	)
}
