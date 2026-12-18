import type { SpaElement } from "@atom.io/spa"

import type { AccentHue } from "../../src/colorclock.ts"
import { COLORCLOCK } from "../../src/colorclock.ts"
import chromata from "../../src/tokens/chromata.json" with { type: "json" }
import type { Grade } from "../../scripts/cast.ts"
import { cast } from "../../scripts/cast.ts"
import css from "./CastClock.module.css"

/** The clock's rings from the rim in: each hue at its truest, drab, muted. */
const RINGS: readonly ((hue: AccentHue) => string)[] = [
	(hue) => chromata.true[hue].hex,
	(hue) => chromata.drab[hue][`40`],
	(hue) => chromata.muted[hue][`40`],
]

/** Twelve even wedges, the first of them centered on twelve o'clock. */
function wedges(colors: readonly string[]): string {
	const step = 360 / colors.length
	const stops = colors.map(
		(color, index) => `${color} ${index * step}deg ${(index + 1) * step}deg`,
	)
	return `conic-gradient(from ${-step / 2}deg, ${stops.join(`, `)})`
}

/**
 * The colorclock as a clock: its twelve hues around three rings, loudest at
 * the rim. With a `grade` every color in it is cast in that atmosphere;
 * without one they are as they were mixed.
 */
export function CastClock(props: { grade?: Grade; label: string }): SpaElement {
	const { grade } = props
	const shown = (hex: string): string => (grade ? cast(hex, grade) : hex)
	return (
		<cast-clock class={css.class} role="img" aria-label={props.label}>
			{RINGS.map((pick, index) => (
				<clock-ring
					key={index}
					data-ring={index}
					style={{
						background: wedges(COLORCLOCK.map((hue) => shown(pick(hue)))),
					}}
				/>
			))}
			<clock-hub />
		</cast-clock>
	)
}
