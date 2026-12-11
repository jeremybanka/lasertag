import type { Meta } from "@storybook/html-vite"

import {
	DitherBoard,
	DitherPanorama,
	DitherStart,
	FrostedDesk,
	GrainBoard,
	GrainPanorama,
	GrainStart,
	SkyBoard,
	SkyMasked,
	SkyPanorama,
	SkyStart,
	SkyTiles,
} from "./Backdrops.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Experiments/Backdrops" }
export default meta

export const Dither = stage(DitherBoard)
export const DitherInPanorama = stage(DitherPanorama)
export const DitherOnStart = stage(DitherStart)
export const Grain = stage(GrainBoard)
export const GrainInPanorama = stage(GrainPanorama)
export const GrainOnStart = stage(GrainStart)
export const Sky = stage(SkyStart)
export const SkySet = stage(SkyBoard)
export const SkyInTiles = stage(SkyTiles)
export const SkyInPanorama = stage(SkyPanorama)
/** Frost is for content over the sky, so this asks for the whole page's. */
export const Frosted = { ...stage(FrostedDesk), parameters: { sky: {} } }
export const SkyAsMask = {
	...stage(SkyMasked),
	parameters: { sky: { within: `[data-sky]` } },
}
