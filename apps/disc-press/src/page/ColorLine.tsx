import type { SpaElement } from "@atom.io/spa"

import css from "./ColorLine.module.css"

/** The colors that a highlight can be. A television shows each of them well. */
const COLORS: Readonly<Record<string, string>> = {
	white: `#f4f1ea`,
	yellow: `#ffc93c`,
	orange: `#f7941d`,
	pink: `#f472b6`,
	violet: `#a78bfa`,
	blue: `#60a5fa`,
	cyan: `#22d3ee`,
	green: `#4ade80`,
}

/** A color, chosen from a few. */
export function ColorLine(props: {
	label: string
	value: string
	/** Whether black is one of them, which a highlight cannot be. */
	black?: boolean
	onChange: (color: string) => void
}): SpaElement {
	return (
		<color-line class={css.class} role="radiogroup" aria-label={props.label}>
			{Object.entries(
				props.black === true ? { black: `#000000`, ...COLORS } : COLORS,
			).map(([name, color]) => (
				<button
					key={name}
					type="button"
					role="radio"
					data-content=""
					aria-label={name}
					title={name}
					aria-checked={color === props.value}
					style={{ background: color }}
					onClick={() => {
						props.onChange(color)
					}}
				/>
			))}
		</color-line>
	)
}
