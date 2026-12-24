import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { SigilName } from "../src/desk/SigilName.tsx"
import { condensedName, renamed } from "../src/sigil-alias.ts"
import { SigilAlias } from "../src/SigilAlias.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { personAtoms } from "./person-state.ts"
import css from "./SigilRename.module.css"

/** Somebody's name, to be changed, and what is offered when it has been. */
export function SigilRename(): SpaElement {
	const id = useId()
	const getPerson = useGetter(personAtoms, id)
	const setPerson = useSetter(personAtoms, id)
	const dispose = useDisposal()
	onCleanup(() => {
		dispose(personAtoms, id)
	})
	return (
		<sigil-rename class={css.class}>
			<SigilName name={getPerson().name} alias={getPerson().alias} melts />
			<TextBox
				header="Name"
				defaultValue={getPerson().name}
				action={{
					icon: `check`,
					label: `save`,
					onClick: (name) => {
						if (condensedName(name) !== ``)
							setPerson((person) => renamed(person, name.trim()))
					},
				}}
			/>
			<SigilAlias
				name={getPerson().name}
				alias={getPerson().alias}
				onAccept={() => {
					setPerson(({ name }) => ({ name }))
				}}
			/>
		</sigil-rename>
	)
}
