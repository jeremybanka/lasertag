import type { Children, SpaElement } from "@atom.io/spa"

import css from "./BarSketch.module.css"

/** The desk’s bar: what is in view and what was done, then the keys. */
export function BarSketch(props: {
	name: string
	said?: string
	/** What was last done. */
	done?: string
	/** What is pinned to the figures. */
	pins?: readonly string[]
	keys: readonly (readonly [key: string, does: string])[]
}): SpaElement {
	return (
		<bar-sketch class={css.class}>
			<span>
				<b>{props.name}</b>
				{props.said === undefined ? null : <span>{props.said}</span>}
				{props.done === undefined ? null : <b>{props.done}</b>}
			</span>
			{props.pins === undefined ? null : (
				<bar-pins>
					{props.pins.map((pin, index) => (
						<span key={pin}>
							<b>{index + 1}</b> {pin}
						</span>
					))}
				</bar-pins>
			)}
			<bar-keys>
				{props.keys.map(([key, does]) => (
					<span key={does}>
						<b>{key}</b> {does}
					</span>
				))}
			</bar-keys>
		</bar-sketch>
	)
}
