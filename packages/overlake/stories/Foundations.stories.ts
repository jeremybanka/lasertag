import type { Meta } from "@storybook/html-vite"

import {
	SegnaviaWeights,
	Colorclock,
	Icons,
	Skies,
	TypeRamp,
} from "./Foundations.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Foundations" }
export default meta

export const Typography = stage(TypeRamp)
export const Segnavia = stage(SegnaviaWeights)
// The colorclock is the old palettes' chart, and every palette is a sky now.
export const Color = { ...stage(Colorclock), name: "❌ Color" }
export const SkySet = stage(Skies)
export const IconSet = stage(Icons)
