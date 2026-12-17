import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { atom, setState } from "atom.io"

import { DiscWorkbench } from "./disc/DiscWorkbench.tsx"

/** The workbench in the whole window, to be pulled about. */
export function Bench(): SpaElement {
	return (
		<demo-window>
			<DiscWorkbench />
		</demo-window>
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

/**
 * One workbench, pulled from each size to the next. Take its corner to find
 * the sizes between, and keep hold of something while you do.
 */
export function Continuum(): SpaElement {
	const getSize = useGetter(sizeAtom)
	const size = (): Size => SIZES[getSize()] ?? (SIZES[0] as Size)
	return (
		<demo-continuum>
			<demo-row>
				{SIZES.map(({ name }, index) => (
					<button
						key={name}
						type="button"
						aria-pressed={index === getSize()}
						onClick={() => {
							setState(sizeAtom, index)
						}}
					>
						{name}
					</button>
				))}
			</demo-row>
			<demo-frame
				style={{
					width: `calc(${size().width} * var(--rpx))`,
					height: `calc(${size().height} * var(--rpx))`,
				}}
			>
				<DiscWorkbench touch={size().touch ?? false} />
			</demo-frame>
		</demo-continuum>
	)
}

/** Every size at once, all with their hands on the same disc. */
export function Family(): SpaElement {
	return (
		<demo-family>
			{SIZES.map(({ name, width, height, touch }) => (
				<demo-frame
					key={name}
					style={{
						width: `calc(${width} * var(--rpx))`,
						height: `calc(${height} * var(--rpx))`,
					}}
				>
					<DiscWorkbench touch={touch ?? false} />
				</demo-frame>
			))}
		</demo-family>
	)
}
