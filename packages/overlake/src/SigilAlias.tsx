import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { PushButton } from "./PushButton.tsx"
import css from "./SigilAlias.module.css"
import { SigilMark } from "./SigilMark.tsx"

/**
 * Beside the field where a name was changed: which name the sigil is still
 * drawn from, and the one the new name would have. It is an offer, not a
 * chore, so it has no color of its own, is not announced, and is shown
 * nowhere else. Without an `alias` there is nothing to offer, and it is not
 * there.
 *
 * `onAccept` is where you drop the alias. `renamed` is what keeps the old
 * name as one.
 */
export function SigilAlias(
	props: ForwardableProps<{
		name: string
		alias?: string | undefined
		onAccept: () => void
	}>,
): SpaElement {
	return (
		<sigil-alias class={css.class}>
			{props.alias === undefined ? null : (
				<alias-offer>
					<alias-side>
						<SigilMark name={props.alias} width="44px" />
						<span>
							The sigil is still
							<br />
							drawn from “{props.alias}”.
						</span>
					</alias-side>
					<alias-side>
						<SigilMark name={props.name} width="44px" />
						<PushButton onClick={props.onAccept}>new sigil</PushButton>
					</alias-side>
				</alias-offer>
			)}
		</sigil-alias>
	)
}
