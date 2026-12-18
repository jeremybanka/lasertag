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

/*
 * A name that starts with a cross is a sample that is not moving forward.
 * Storybook reads names without running this file, so each is written out.
 * Addresses are unchanged, since those come from the export's name.
 */

// The dotted field lost each place it was tried for: a panorama's ground is
// contour lines now, Start's tiles are windows over a plain page, and the
// page's own texture is grain. Textures go one to a screen.
export const Dither = { ...stage(DitherBoard), name: "❌ Dither" }
export const DitherInPanorama = {
	...stage(DitherPanorama),
	name: "❌ Dither In Panorama",
}
export const DitherOnStart = {
	...stage(DitherStart),
	name: "❌ Dither On Start",
}
export const Grain = stage(GrainBoard)
// Grain won, but this panorama's ground is the dotted field.
export const GrainInPanorama = {
	...stage(GrainPanorama),
	name: "❌ Grain In Panorama",
}
export const GrainOnStart = stage(GrainStart)
// The sky is always contained: it shows through windows and one opening,
// and never fills the page or meets three or four of its edges.
export const Sky = { ...stage(SkyStart), name: "❌ Sky" }
export const SkySet = stage(SkyBoard)
export const SkyInTiles = stage(SkyTiles)
export const SkyInPanorama = {
	...stage(SkyPanorama),
	name: "❌ Sky In Panorama",
}
/**
 * Frost is for content over the sky, so this asks for the whole page's.
 * It needs the sky behind the page, and it bounds a box with the dots.
 */
export const Frosted = {
	...stage(FrostedDesk),
	name: "❌ Frosted",
	parameters: { sky: {} },
}
// Each surface is a window now, not a hole in a mask over a sky painted
// behind the page: a window has grain and reaches a dialog, and a mask does
// neither.
export const SkyAsMask = stage(SkyMasked)
