import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../src/SigilMark.tsx"
import { BookParts } from "./BookParts.tsx"
import { useDrawnName } from "./sigil-draft.ts"
import { SigilCells } from "./SigilCells.tsx"
import { SigilLine } from "./SigilLine.tsx"

/** What a sigil is made of, drawn from the name that is written on its page. */
export function SigilParts(): SpaElement {
	const drawnName = useDrawnName()
	return (
		<BookParts
			parts={[
				{
					name: `eleven cells`,
					says: `To each side, so 121, for every name and at every size. Fewer, and people begin to share one. More, and a row of a list has no room for it.`,
					draw: () => <SigilCells name={drawnName()} />,
				},
				{
					name: `twenty-one of them`,
					says: `Only the colored ones are taken from the name. The paler of them are empty, and say as much as the full ones. The other hundred are the same cells in a mirror, so a sigil has no top and no wrong way round.`,
					draw: () => <SigilCells name={drawnName()} deciding />,
				},
				{
					name: `one color`,
					says: `The accent, or a color that the person has chosen. It is known by its shape, so a color is never what tells two apart.`,
					draw: () => (
						<SigilLine>
							<SigilMark name={drawnName()} width="55px" />
							<SigilMark name={drawnName()} width="55px" hue="green" />
						</SigilLine>
					),
				},
				{
					name: `whole pixels`,
					says: `A row has it at 22 pixels, which is two to a cell, and it is not known by sight any smaller. Every other size is best as a multiple of eleven.`,
					draw: () => (
						<SigilLine>
							{[22, 33, 55].map((size) => (
								<SigilMark key={size} name={drawnName()} width={`${size}px`} />
							))}
						</SigilLine>
					),
				},
			]}
		/>
	)
}
