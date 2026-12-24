import type { SpaElement } from "@atom.io/spa"

import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { CrossMarks } from "../src/CrossMarks.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { FACES } from "../stories/pictures.ts"
import { BookKin } from "./BookKin.tsx"
import type { Part } from "./BookParts.tsx"

const KIN: readonly Part[] = [
	{
		name: `a sigil`,
		says: `says which one it is. Nobody can work it out. It is learned, as a face is.`,
		draw: () => <SigilMark name="Lars Holm" width="55px" />,
	},
	{
		name: `an icon`,
		says: `says what something does, or what kind of thing it is. It is the same for everybody, and can be guessed.`,
		draw: () => <MetroIcon name="mail" />,
	},
	{
		name: `a photograph`,
		says: `says who it is as well, and is better at it. A sigil is for whoever has none.`,
		draw: () => (
			<ContactAvatar name="Ana Ferreira" image={FACES[`Ana Ferreira`]} />
		),
	},
	{
		name: `a token`,
		says: `looks the same and is not. SigilMark draws one from a uuid, and it can be read back into it. A name cannot be read out of a sigil, but anybody can check a guess.`,
		draw: () => (
			<SigilMark uuid="6f1c9a52-3b7e-4d08-9c41-a2e57b90d3f6" width="62px" />
		),
	},
	{
		name: `crosses`,
		says: `say nothing at all. They are there to show where a page is divided.`,
		draw: () => <CrossMarks columns={3} rows={3} size={12} />,
	},
]

/** A sigil beside whatever is taken for one, and what tells them apart. */
export function SigilKin(): SpaElement {
	return <BookKin kin={KIN} />
}
