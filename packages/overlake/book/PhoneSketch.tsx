import type { Children, SpaElement } from "@atom.io/spa"

import css from "./PhoneSketch.module.css"

/** A phone, at rather over half its size, with real components in it. */
export function PhoneSketch(props: {
	children?: Children
	/** What is along its bottom edge. */
	foot?: Children
	/** What has opened over the page, and how much of it that covers. */
	over?: Children
	covers?: `all` | `some`
}): SpaElement {
	return (
		<phone-sketch class={css.class}>
			<phone-page>{props.children}</phone-page>
			{props.foot === undefined ? null : <phone-foot>{props.foot}</phone-foot>}
			{props.over === undefined ? null : (
				<phone-over data-covers={props.covers ?? `some`}>
					{props.over}
				</phone-over>
			)}
		</phone-sketch>
	)
}
