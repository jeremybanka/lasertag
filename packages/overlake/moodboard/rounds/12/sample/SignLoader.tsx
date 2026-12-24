import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount, useGetter, useId, useSetter } from "@atom.io/spa"
import { atomFamily } from "atom.io"

import type { DitherPattern } from "../../../../src/dither.ts"
import { SigilMark } from "../../../../src/SigilMark.tsx"
import { namedSigil, sigilPattern } from "../../../../src/sigils.ts"
import type { Logo } from "../../../../stories/logo-state.ts"
import { wander } from "../../../../stories/logo-state.ts"
import { isStill } from "./beat.ts"

const drawn = (...rows: string[]): DitherPattern => ({
	columns: rows.length,
	rows: rows.length,
	bounded: true,
	cells: rows.map((row) => [...row].map((cell) => cell === `#`)),
})

/** A drop, and what it runs out into before it is a drop again. */
const BREATH = [
	drawn(
		`.......`,
		`.......`,
		`..###..`,
		`..###..`,
		`..###..`,
		`.......`,
		`.......`,
	),
	drawn(
		`...#...`,
		`...#...`,
		`..###..`,
		`#######`,
		`..###..`,
		`...#...`,
		`...#...`,
	),
	drawn(
		`..###..`,
		`.#...#.`,
		`#..#..#`,
		`#.###.#`,
		`#..#..#`,
		`.#...#.`,
		`..###..`,
	),
	drawn(
		`##...##`,
		`#.....#`,
		`...#...`,
		`..###..`,
		`...#...`,
		`#.....#`,
		`##...##`,
	),
]

type Turning = { logo: Logo; at: number }

const turningAtoms = atomFamily<Turning, string>({
	key: `turningSign`,
	default: () => ({
		logo: { pattern: sigilPattern(namedSigil(`overlake`)), changed: [] },
		at: 2,
	}),
})

/** A sign that is never done: it wanders a cell at a time, or breathes. */
export function SignLoader(props: {
	look: `breathe` | `wander`
	speed: number
	width: number
}): SpaElement {
	const id = useId()
	const getSign = useGetter(turningAtoms, id)
	const setSign = useSetter(turningAtoms, id)
	let timer = 0
	const turn = (): void => {
		if (!isStill())
			setSign(({ logo, at }) => ({ logo: wander(logo), at: at + 1 }))
		timer = window.setTimeout(turn, 1000 / props.speed)
	}
	onMount(() => {
		timer = window.setTimeout(turn, 500)
	})
	onCleanup(() => {
		clearTimeout(timer)
	})
	const pattern = (): DitherPattern =>
		props.look === `wander`
			? getSign().logo.pattern
			: BREATH[getSign().at % BREATH.length]!
	return (
		<SigilMark
			pattern={pattern()}
			melts
			label="loading"
			width={`${props.width}px`}
		/>
	)
}
