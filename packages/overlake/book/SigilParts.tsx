import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../src/SigilMark.tsx"
import css from "./SigilParts.module.css"
import { SigilLine } from "./SigilLine.tsx"

const NAME = `Ana Ferreira`

const PARTS = [
	{
		of: `cells`,
		name: `eleven cells`,
		says: `To each side, for every name and at every size. Fewer, and people begin to share one. More, and a row of a list has no room for it.`,
	},
	{
		of: `eighth`,
		name: `one eighth`,
		says: `Only this much is drawn from the name. The rest is that eighth in a mirror, seven times, so a sigil has no top and no wrong way round.`,
	},
	{
		of: `color`,
		name: `one color`,
		says: `The accent, or a color that the person has chosen. It is known by its shape, so a color is never what tells two apart.`,
	},
	{
		of: `size`,
		name: `whole pixels`,
		says: `A row has it at 22 pixels, which is two to a cell, and it is not known by sight any smaller. Every other size is best as a multiple of eleven.`,
	},
] as const

/** What a sigil is made of: four drawings, and a few words under each. */
export function SigilParts(): SpaElement {
	const draw = (of: (typeof PARTS)[number][`of`]) => {
		if (of === `color`) {
			return (
				<SigilLine>
					<SigilMark name={NAME} width="55px" />
					<SigilMark name={NAME} width="55px" hue="green" />
				</SigilLine>
			)
		}
		if (of === `size`) {
			return (
				<SigilLine>
					{[22, 33, 55].map((size) => (
						<SigilMark key={size} name={NAME} width={`${size}px`} />
					))}
				</SigilLine>
			)
		}
		return (
			<part-square data-of={of}>
				<SigilMark
					name={NAME}
					width="110px"
					strength={of === `eighth` ? 0.25 : 1}
				/>
				{of === `eighth` ? <SigilMark name={NAME} width="110px" /> : null}
			</part-square>
		)
	}
	return (
		<sigil-parts class={css.class}>
			<ul>
				{PARTS.map(({ of, name, says }) => (
					<li key={of}>
						<part-drawing>{draw(of)}</part-drawing>
						<strong>{name}</strong>
						<p>{says}</p>
					</li>
				))}
			</ul>
		</sigil-parts>
	)
}
