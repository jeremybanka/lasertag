import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import type { Disc } from "../model/disc.ts"
import { choose } from "./ask-state.ts"
import type { Keeping } from "./disc-state.ts"
import { discSelector, keepingAtom } from "./disc-state.ts"
import css from "./DiscName.module.css"
import { heardAtom, troubleAtom } from "./link.ts"

const KEEPING: Partial<Record<Keeping, string>> = {
	keeping: `saving`,
	lost: `not saved, trying again`,
}

/**
 * The disc's name on the bar, which is the way to the others. What has gone
 * wrong is said in its place, until it is pressed.
 */
export function DiscName(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getKeeping = useGetter(keepingAtom)
	const getHeard = useGetter(heardAtom)
	const getTrouble = useGetter(troubleAtom)
	const setTrouble = useSetter(troubleAtom)
	const wrong = (): string | undefined =>
		getTrouble() ?? (getHeard() ? undefined : `the server cannot be reached`)
	return (
		<disc-name class={css.class}>
			<button
				type="button"
				tabIndex={-1}
				data-content=""
				data-wrong={
					wrong() !== undefined || getKeeping() === `lost` ? `` : undefined
				}
				title={wrong() === undefined ? `open another disc` : `put this away`}
				onClick={() => {
					if (getTrouble() === undefined) choose(`disc`)
					else setTrouble(undefined)
				}}
			>
				{wrong() ?? KEEPING[getKeeping()] ?? getDisc()?.name}
			</button>
		</disc-name>
	)
}
