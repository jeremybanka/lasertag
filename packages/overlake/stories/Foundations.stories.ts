import type { Meta } from "@storybook/html-vite"

import { GrainBoard, GrainStart, SkyBoard } from "./Backdrops.demo.tsx"
import { AccentBoard } from "./cast/AccentBoard.tsx"
import { ClockBoard, PictureBoard } from "./cast/CastBoard.tsx"
import {
	IconLibrary,
	Icons,
	SegnaviaWeights,
	Skies,
	TypeRamp,
} from "./Foundations.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Foundations" }
export default meta

export const Typography = stage(TypeRamp)
export const Segnavia = stage(SegnaviaWeights)
export const Color = stage(ClockBoard)
export const AccentSet = stage(AccentBoard)
export const ColorOfPictures = stage(PictureBoard)
export const SkySet = stage(Skies)
export const Weather = stage(SkyBoard)
export const Grain = stage(GrainBoard)
export const GrainOnStart = stage(GrainStart)
export const IconSet = stage(Icons)
export const IconLibrarySet = stage(IconLibrary)
