import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { SigilMark } from "../src/SigilMark.tsx"
import { TextBox } from "../src/TextBox.tsx"
import css from "./SigilTry.module.css"
import { draftAtoms } from "./plate-state.ts"
import { SigilLine } from "./SigilLine.tsx"

const KEY = `sigil`
const FIRST = `Ana Ferreira`

/** A field, and the sigil of whatever is written in it. */
export function SigilTry(): SpaElement {
	const getName = useGetter(draftAtoms, KEY)
	const setName = useSetter(draftAtoms, KEY)
	setName(FIRST)
	return (
		<sigil-try class={css.class}>
			<TextBox
				header="A name"
				value={getName()}
				onInput={(name) => {
					setName(name)
				}}
			/>
			<SigilLine>
				<SigilMark name={getName()} width="22px" />
				<SigilMark name={getName()} width="55px" />
				<SigilMark
					name={getName()}
					width="110px"
					label={`the sigil of ${getName()}`}
				/>
			</SigilLine>
		</sigil-try>
	)
}
