import type { Meta } from "@storybook/react-vite"

import {
	DitherBoard,
	DitherPanorama,
	DitherStart,
	GrainBoard,
	GrainPanorama,
	GrainStart,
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
