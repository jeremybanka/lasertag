import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { CapabilityBoundary } from "@atom.io/spa/capability-boundary"

import { FLOATING } from "./floating.ts"
import css from "./JumpList.module.css"
import type { JumpGroup } from "./JumpRows.tsx"
import { JumpRows } from "./JumpRows.tsx"

export type { JumpGroup, JumpRow } from "./JumpRows.tsx"

/**
 * The long list at a desk, with its jump list. Each group's letter hangs in
 * the margin beside its rows and stays at the top while they pass, so no row
 * is spent on a heading.
 *
 * On the phone a touch on a heading fills the screen with every letter. Here
 * the letters come out as a small block of tiles under the letter that was
 * asked, and the list stays in view around it. `g` brings it out, or a click
 * on a letter in the margin. Then a letter is a place to go, not a command:
 * `g` then `k` is two keystrokes to anywhere under K. The arrows walk the
 * tiles and Enter goes to the lit one. Letters with nothing under them are
 * dim and cannot be gone to. Escape, the keys going elsewhere, or a press
 * anywhere but the list and the index puts it away.
 *
 * With the index away, `q` and `e` go a group back and a group on. `x` asks
 * for a row to be struck, and `onStrike` decides what that means.
 */
export function JumpList(
	props: ForwardableProps<{
		label: string
		groups: readonly JumpGroup[]
		onStrike?: (row: string) => void
	}>,
): SpaElement {
	return (
		<jump-list class={css.class}>
			<CapabilityBoundary capabilities={FLOATING}>
				<JumpRows
					label={props.label}
					groups={props.groups}
					onStrike={props.onStrike}
				/>
			</CapabilityBoundary>
		</jump-list>
	)
}
