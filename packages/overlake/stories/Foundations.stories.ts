import type { Meta } from "@storybook/react-vite"

import {
	BrahminWeights,
	Colorclock,
	Icons,
	TypeRamp,
} from "./Foundations.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Foundations" }
export default meta

export const Typography = stage(TypeRamp)
export const Brahmin = stage(BrahminWeights)
export const Color = stage(Colorclock)
export const IconSet = stage(Icons)
