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
export const Color = stage(Colorclock)
export const SkySet = stage(Skies)
export const IconSet = stage(Icons)
