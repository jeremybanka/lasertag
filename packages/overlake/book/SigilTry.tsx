import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { condensedName } from "../src/sigil-alias.ts"
import { SigilMark } from "../src/SigilMark.tsx"
import { TextBox } from "../src/TextBox.tsx"
import css from "./SigilTry.module.css"
import { draftAtoms } from "./plate-state.ts"
import { FIRST_NAME, SIGIL_DRAFT, useDrawnName } from "./sigil-draft.ts"
import { SigilLine } from "./SigilLine.tsx"

/** A field, and the sigil of whatever is written in it. */
export function SigilTry(): SpaElement {
	const getDraft = useGetter(draftAtoms, SIGIL_DRAFT)
	const setDraft = useSetter(draftAtoms, SIGIL_DRAFT)
	const drawnName = useDrawnName()
	setDraft(FIRST_NAME)
	return (
		<sigil-try class={css.class}>
			<TextBox
				header="A name"
				value={getDraft()}
				placeholder={FIRST_NAME}
				description={`Drawn from “${condensedName(drawnName())}”.`}
				onInput={(name) => {
					setDraft(name)
				}}
			/>
			<SigilLine>
				<SigilMark name={drawnName()} width="22px" melts />
				<SigilMark name={drawnName()} width="55px" melts />
				<SigilMark
					name={drawnName()}
					width="110px"
					melts
					label={`the sigil of ${drawnName()}`}
				/>
			</SigilLine>
		</sigil-try>
	)
}
