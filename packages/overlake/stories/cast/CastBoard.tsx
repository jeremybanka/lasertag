import type { SpaElement } from "@atom.io/spa"

import { COLORCLOCK } from "../../src/colorclock.ts"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import { PageGround } from "../../src/PageGround.tsx"
import { PageHeader } from "../../src/PageHeader.tsx"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../../src/sky.ts"
import { TextBlock } from "../../src/TextBlock.tsx"
import chromata from "../../src/tokens/chromata.json" with { type: "json" }
import { FACES } from "../pictures.ts"
import type { Grade } from "../../scripts/cast.ts"
import { gradeOf, hueOf, pictureGradeOf } from "../../scripts/cast.ts"
import css from "./CastBoard.module.css"
import { CastClock } from "./CastClock.tsx"
import { CastPicture } from "./CastPicture.tsx"

const percent = (share: number): string => `${Math.round(share * 100)}%`

/** The colorclock's name for a hue in degrees: the nearest of the twelve. */
function named(degrees: number): string {
	let best = COLORCLOCK[0] as string
	let least = 360
	for (const hue of COLORCLOCK) {
		const away = Math.abs(
			((hueOf(chromata.true[hue].hex) - degrees + 540) % 360) - 180,
		)
		if (away < least) [best, least] = [hue, away]
	}
	return best
}

/** A grade in a line: which hues it lets saturate, and what the rest keep. */
function said(grade: Grade): string {
	if (grade.floor === grade.gain) return `every hue to ${percent(grade.gain)}`
	const keys = grade.keys
		.filter(({ weight }) => weight >= 0.5)
		.map(({ hue }) => named(hue))
	const hues = [...new Set(keys)].join(` and `)
	return `${hues} to ${percent(grade.gain)}, the rest to ${percent(grade.floor)}`
}

/**
 * The colorclock, cast in every atmosphere: twenty grades, one for each
 * weather at each part of the day. Each cell is that atmosphere's own page,
 * and what it shows is `pictures` of people or the clock, by `shows`.
 */
function Board(props: { shows: `clock` | `pictures` }): SpaElement {
	const faces = [`Ana Ferreira`, `Arjun Rao`, `Lin Wei`] as const
	const sample = (grade?: Grade): SpaElement =>
		props.shows === `clock` ? (
			<cell-clock>
				<CastClock
					{...(grade ? { grade } : {})}
					label={grade ? `The colorclock, cast` : `The colorclock, as mixed`}
				/>
			</cell-clock>
		) : (
			<cell-faces>
				{faces.map((name) => (
					<CastPicture
						key={name}
						src={FACES[name] as string}
						label={name}
						{...(grade ? { grade } : {})}
					/>
				))}
			</cell-faces>
		)
	return (
		<cast-board class={css.class}>
			<PageGround />
			<PageHeader application="Color" title="cast" />
			<TextBlock variant="subtle">
				{props.shows === `pictures`
					? `Every atmosphere has a grade for pictures. They stay cheerful under cloud, rain and snow and at dawn, and by day their white is brighter than the page.`
					: `Every atmosphere has a grade. A color brought into it keeps its hue, and is let keep more or less of its color by what that hue is. White lands on the lightest thing there and black on the darkest.`}
			</TextBlock>
			<board-key>
				{sample()}
				<TextBlock variant="subtle">
					{props.shows === `clock`
						? `As mixed: twelve hues, at their truest on the rim, then drab, then muted.`
						: `As taken. None of these people exists.`}
				</TextBlock>
			</board-key>
			<board-grid>
				{SKY_CONDITIONS.map((condition) =>
					DAYPARTS.map((daypart) => {
						const grade = (
							props.shows === `pictures` ? pictureGradeOf : gradeOf
						)(condition, daypart)
						return (
							<board-cell
								key={skyPalette(condition, daypart)}
								data-palette={skyPalette(condition, daypart)}
							>
								<NoiseGrain />
								<cell-face>
									{sample(grade)}
									<strong>
										{condition.replace(`-`, ` `)} {daypart}
									</strong>
									<small>{said(grade)}</small>
								</cell-face>
							</board-cell>
						)
					}),
				)}
			</board-grid>
		</cast-board>
	)
}

export function ClockBoard(): SpaElement {
	return <Board shows="clock" />
}

export function PictureBoard(): SpaElement {
	return <Board shows="pictures" />
}
