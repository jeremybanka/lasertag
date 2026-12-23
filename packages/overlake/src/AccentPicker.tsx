import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { useGetter, useId, useSetter } from "@atom.io/spa"

import type { AccentChoice } from "./accent.ts"
import { ACCENT_CHOICES, accentAt } from "./accent.ts"
import css from "./AccentPicker.module.css"
import { hoverSky } from "./hover-sky.ts"
import { moonAge, moonlitPath } from "./moon.ts"
import { accentChoiceAtom, moonPhaseSelector } from "./state/accent.ts"
import { skyClockAtom } from "./state/sky.ts"

/**
 * Where a person chooses their accent: the moon's color, which changes with
 * its phase, none, which leaves it to the sky, or one of eleven hues.
 *
 * Every swatch is the color as this sky has it, which is what they will see.
 * Along its foot are the dark and the bright of it, and a small square of the
 * color itself, in no light at all.
 *
 * The choice is `accentChoiceAtom`: it is kept between visits, and
 * `followTheSky` or `followTheAccent` puts it on the page at once.
 */
export function AccentPicker(
	props: ForwardableProps<{
		header?: string
		onChange?: (choice: AccentChoice) => void
	}>,
): SpaElement {
	const name = useId()
	const getChoice = useGetter(accentChoiceAtom)
	const setChoice = useSetter(accentChoiceAtom)
	const getClock = useGetter(skyClockAtom)
	const getPhase = useGetter(moonPhaseSelector)
	return (
		<accent-picker class={css.class}>
			{props.header ? <small>{props.header}</small> : null}
			<accent-swatches role="radiogroup" aria-label={props.header ?? `Accent`}>
				{ACCENT_CHOICES.map((choice) => (
					<label
						key={choice}
						data-choice={choice}
						data-accent={accentAt(choice, getClock())}
						{...hoverSky}
					>
						<input
							type="radio"
							name={name}
							value={choice}
							checked={getChoice() === choice}
							onChange={() => {
								setChoice(choice)
								props.onChange?.(choice)
							}}
						/>
						<swatch-rim data-opens="" />
						<swatch-face>
							{choice === `moon` ? (
								<svg viewBox="-1 -1 2 2" aria-hidden="true">
									<circle r="1" />
									<path d={moonlitPath(moonAge(getClock()))} />
								</svg>
							) : null}
							<span>
								{choice}
								{choice === `moon` ? <small>{getPhase()}</small> : null}
								{choice === `none` ? <small>the sky’s own</small> : null}
							</span>
							<swatch-parts aria-hidden="true">
								<i data-part="dark" />
								<i data-part="bright" />
								<i data-part="true" />
							</swatch-parts>
						</swatch-face>
						<swatch-tick aria-hidden="true" />
					</label>
				))}
			</accent-swatches>
		</accent-picker>
	)
}
