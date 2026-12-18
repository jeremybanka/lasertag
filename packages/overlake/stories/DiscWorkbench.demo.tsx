import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { atom, setState } from "atom.io"

import { DiscWorkbench } from "./disc/DiscWorkbench.tsx"
import { SizeFrame } from "./disc/SizeFrame.tsx"
import { SizePage } from "./disc/SizePage.tsx"

/** The workbench in the whole window, to be pulled about. */
export function Bench(): SpaElement {
	return (
		<demo-bench>
			<DiscWorkbench />
		</demo-bench>
	)
}

type Size = { name: string; width: number; height: number; touch?: boolean }

/** Sizes in reference pixels: 480 is a phone's width. */
const SIZES: Size[] = [
	{ name: `phone`, width: 480, height: 1000, touch: true },
	{ name: `on its side`, width: 1000, height: 480, touch: true },
	{ name: `tablet`, width: 960, height: 1280, touch: true },
	{ name: `half a screen`, width: 900, height: 1100 },
	{ name: `laptop`, width: 1640, height: 1000 },
	{ name: `wide`, width: 2500, height: 1200 },
]

const sizeAtom = atom<number>({ key: `discDemoSize`, default: 0 })

/** The widest of them: a set of frames is drawn at the scale that fits it. */
const WIDEST = Math.max(...SIZES.map(({ width }) => width))

/**
 * One workbench, pulled from each size to the next. Take its corner to find
 * the sizes between, and keep hold of something while you do. A size wider
 * than the window is drawn smaller, so every layout can be reached from any.
 */
export function Continuum(): SpaElement {
	const getSize = useGetter(sizeAtom)
	const size = (): Size => SIZES[getSize()] ?? (SIZES[0] as Size)
	return (
		<SizePage
			sizes={SIZES.map(({ name }) => name)}
			chosen={getSize()}
			onChoose={(index) => {
				setState(sizeAtom, index)
			}}
		>
			<SizeFrame
				name={size().name}
				width={size().width}
				height={size().height}
				touch={size().touch ?? false}
				pull
			/>
		</SizePage>
	)
}

/**
 * Every size at once, all with their hands on the same disc, each under its
 * name and all at one scale, so they can be told apart and compared.
 */
export function Family(): SpaElement {
	return (
		<SizePage>
			{SIZES.map(({ name, width, height, touch }) => (
				<SizeFrame
					key={name}
					name={name}
					width={width}
					height={height}
					touch={touch ?? false}
					fit={WIDEST}
				/>
			))}
		</SizePage>
	)
}
