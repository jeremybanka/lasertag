import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../src/SigilMark.tsx"
import { useDrawnName } from "./sigil-draft.ts"
import { SigilCells } from "./SigilCells.tsx"
import css from "./SigilParts.module.css"
import { SigilLine } from "./SigilLine.tsx"

const PARTS = [
	{
		of: `cells`,
		name: `eleven cells`,
		says: `To each side, so 121, for every name and at every size. Fewer, and people begin to share one. More, and a row of a list has no room for it.`,
	},
	{
		of: `deciding`,
		name: `twenty-one of them`,
		says: `Only the colored ones are taken from the name. The paler of them are empty, and say as much as the full ones. The other hundred are the same cells in a mirror, so a sigil has no top and no wrong way round.`,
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

/**
 * What a sigil is made of: four drawings, of the name
 * that is written at the top of the page, and a few words under each.
 */
export function SigilParts(): SpaElement {
	const drawnName = useDrawnName()
	const draw = (of: (typeof PARTS)[number][`of`]) => {
		if (of === `color`) {
			return (
				<SigilLine>
					<SigilMark name={drawnName()} width="55px" />
					<SigilMark name={drawnName()} width="55px" hue="green" />
				</SigilLine>
			)
		}
		if (of === `size`) {
			return (
				<SigilLine>
					{[22, 33, 55].map((size) => (
						<SigilMark key={size} name={drawnName()} width={`${size}px`} />
					))}
				</SigilLine>
			)
		}
		return <SigilCells name={drawnName()} deciding={of === `deciding`} />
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
