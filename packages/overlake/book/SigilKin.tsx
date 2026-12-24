import type { SpaElement } from "@atom.io/spa"

import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { CrossMarks } from "../src/CrossMarks.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { FACES } from "../stories/pictures.ts"
import css from "./SigilKin.module.css"

const KIN = [
	{
		of: `sigil`,
		name: `a sigil`,
		says: `says which one it is. Nobody can work it out. It is learned, as a face is.`,
	},
	{
		of: `icon`,
		name: `an icon`,
		says: `says what something does, or what kind of thing it is. It is the same for everybody, and can be guessed.`,
	},
	{
		of: `photograph`,
		name: `a photograph`,
		says: `says who it is as well, and is better at it. A sigil is for whoever has none.`,
	},
	{
		of: `token`,
		name: `a token`,
		says: `looks the same and is not. SigilMark draws one from a uuid, and it can be read back into it. A name cannot be read out of a sigil, but anybody can check a guess.`,
	},
	{
		of: `crosses`,
		name: `crosses`,
		says: `say nothing at all. They are there to show where a page is divided.`,
	},
] as const

/** A sigil beside whatever is taken for one, and what tells them apart. */
export function SigilKin(): SpaElement {
	const draw = (of: (typeof KIN)[number][`of`]) => {
		switch (of) {
			case `sigil`:
				return <SigilMark name="Lars Holm" width="55px" />
			case `icon`:
				return <MetroIcon name="mail" />
			case `photograph`:
				return (
					<ContactAvatar name="Ana Ferreira" image={FACES[`Ana Ferreira`]} />
				)
			case `token`:
				return (
					<SigilMark uuid="6f1c9a52-3b7e-4d08-9c41-a2e57b90d3f6" width="62px" />
				)
			case `crosses`:
				return <CrossMarks columns={3} rows={3} size={12} />
		}
	}
	return (
		<sigil-kin class={css.class}>
			<dl>
				{KIN.map(({ of, name, says }) => (
					<div key={of}>
						<kin-drawing>{draw(of)}</kin-drawing>
						<dt>{name}</dt>
						<dd>{says}</dd>
					</div>
				))}
			</dl>
		</sigil-kin>
	)
}
