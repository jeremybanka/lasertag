import type { SpaElement } from "@atom.io/spa"

import { PushButton } from "../src/PushButton.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./PagePlate.module.css"
import { RowSketch } from "./RowSketch.tsx"
import { useStep } from "./use-step.ts"

const ROOM = 4
const TRAINS = Array.from({ length: 12 }, (_, index) => ({
	text: `Train ${index + 1}`,
	tail: `${String(6 + index).padStart(2, `0`)}:15`,
}))

/** A long list, a few at a time: turned a page at a time if `whole`, or a row. */
export function PagePlate(props: { whole: boolean }): SpaElement {
	const [getFirst, setFirst] = useStep()
	const by = (): number => (props.whole ? ROOM : 1)
	const last = TRAINS.length - ROOM
	return (
		<page-plate class={css.class}>
			<RowSketch rows={TRAINS.slice(getFirst(), getFirst() + ROOM)} />
			<ButtonLine>
				<PushButton
					onClick={() => {
						setFirst(getFirst() + by() > last ? 0 : getFirst() + by())
					}}
				>
					next page
				</PushButton>
			</ButtonLine>
		</page-plate>
	)
}
