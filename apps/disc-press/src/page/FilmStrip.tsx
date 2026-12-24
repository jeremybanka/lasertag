import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./FilmStrip.module.css"
import { frameUrl } from "./link.ts"

/** Frames from one time to another, side by side. */
export function FilmStrip(
	props: ForwardableProps<{
		footage: string
		from: number
		to: number
		/** How many there are. */
		count?: number
	}>,
): SpaElement {
	const times = (): number[] => {
		const count = props.count ?? 12
		const step = (props.to - props.from) / count
		return Array.from(
			{ length: count },
			(_, at) => props.from + (at + 0.5) * step,
		)
	}
	return (
		<film-strip class={css.class}>
			{times().map((time, at) => (
				<img
					key={at}
					src={frameUrl(props.footage, time, 96)}
					alt=""
					draggable={false}
				/>
			))}
		</film-strip>
	)
}
