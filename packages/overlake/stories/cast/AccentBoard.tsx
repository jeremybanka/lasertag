import type { SpaElement } from "@atom.io/spa"

import type { AccentName } from "../../src/accent.ts"
import { ACCENT_HUES } from "../../src/accent.ts"
import {
	MOON_PHASES,
	MOON_STAGES,
	moonlitPath,
	STAGE_OF_PHASE,
} from "../../src/moon.ts"
import { PageGround } from "../../src/PageGround.tsx"
import { PageHeader } from "../../src/PageHeader.tsx"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../../src/sky.ts"
import { TextBlock } from "../../src/TextBlock.tsx"
import css from "./AccentBoard.module.css"

const NAMES: AccentName[] = [`none`, ...MOON_STAGES, ...ACCENT_HUES]

/** The moon's month, and every accent as a fill and as text in all twenty skies. */
export function AccentBoard(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Color" title="accents" />
			<TextBlock variant="subtle">
				The moon’s accent goes by its phase. Every accent is cast in the sky it
				is under, then set as light or dark as it takes to be read there.
			</TextBlock>
			<accent-board class={css.class}>
				<moon-month>
					{MOON_PHASES.map((phase, index) => (
						<moon-day key={phase} data-accent={STAGE_OF_PHASE[phase]}>
							<svg viewBox="-1 -1 2 2" aria-hidden="true">
								<circle r="1" />
								<path d={moonlitPath(index / 8)} />
							</svg>
							<b>{phase}</b>
							<small>{STAGE_OF_PHASE[phase]}</small>
						</moon-day>
					))}
				</moon-month>
				{SKY_CONDITIONS.flatMap((condition) =>
					DAYPARTS.map((daypart) => (
						<accent-sky
							key={`${condition}-${daypart}`}
							data-palette={skyPalette(condition, daypart)}
						>
							<small>
								{condition} {daypart}
							</small>
							{NAMES.map((name) => (
								<accent-pair key={name} data-accent={name}>
									<b>{name}</b>
									<i>{name}</i>
								</accent-pair>
							))}
						</accent-sky>
					)),
				)}
			</accent-board>
		</demo-page>
	)
}
