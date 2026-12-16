import { rect } from "../../geometry.ts"
import type { Card, Knob, Settings } from "../../scene.ts"
import { mount, sketch } from "./study.ts"

export type Material = "polish" | "burn" | "satin"
export type Layout =
	| "sleeve"
	| "files"
	| "corners"
	| "ends"
	| "field"
	| "weather"
	| "letter"
	| "stamp"
export type Study = Card & { layout: Layout; material: Material }
export function windowBox(
	layout: Layout,
	portrait: boolean,
): readonly [number, number, number, number] {
	switch (layout) {
		case "sleeve":
			return portrait ? [0, 0.43, 1, 0.9] : [0.49, 0, 0.94, 1]
		case "files":
			return portrait ? [0.07, 0, 0.93, 0.49] : [0.48, 0, 0.94, 1]
		case "ends":
			return [0.145, 0.435, 0.855, 0.565]
		case "corners":
			return portrait ? [0, 0.06, 1, 0.26] : [0.7, 0, 0.94, 1]
		case "field":
			return portrait ? [0, 0.57, 1, 0.94] : [0.53, 0, 1, 1]
		case "weather":
			return portrait ? [0, 0, 1, 0.55] : [0, 0, 0.59, 1]
		case "letter":
			return portrait ? [0, 0.07, 1, 0.32] : [0, 0, 1, 0.35]
		case "stamp":
			return portrait ? [0.1, 0.11, 0.9, 0.61] : [0.29, 0.085, 0.71, 0.73]
	}
}
const cards: Study[] = []
function knob(
	label: string,
	value: number,
	min: number,
	max: number,
	step: number,
): Knob {
	return { label, value, min, max, step }
}
const stroke = knob("stroke", 2, 1, 5, 0.25)
function add(
	suit: string,
	id: string,
	layout: Layout,
	title: string,
	look: string,
	material: Material,
	condition: Settings["condition"],
	daypart: Settings["daypart"],
	custom: Record<string, Knob> = {},
) {
	const glass = layout !== "corners" && layout !== "ends"
	const study: Study = {
		id,
		suit,
		title,
		look,
		layout,
		material,
		start: { condition, daypart, seed: 3, depth: "deep", grain: "both" },
		knobs: {
			...custom,
			...(glass
				? {
						tone: knob(
							"glass",
							material === "satin" ? 0.19 : 0.26,
							0.06,
							0.62,
							0.01,
						),
					}
				: {}),
			grain: knob("grain", 1.6, 0, 2, 0.05),
		},
		openings: (view) => [rect(view, ...windowBox(layout, view.w <= view.h))],
		mount: (settings, parent) => mount(study, settings, parent),
		sketch: (settings) => sketch(study, settings),
	}
	cards.push(study)
}
const materials = ["polish", "burn", "satin"] as const
for (const finish of materials) {
	const title = {
		polish: "Paper in the glass",
		burn: "Burn and dodge",
		satin: "Satin in the light",
	}[finish]
	const look = {
		polish:
			"The cut takes its tint from the paper. Tap the album title to change the recording.",
		burn: "The moving sky lightens or deepens inside the engraving. Try T to change the light.",
		satin:
			"A softer impression with visible grain and a narrow lit edge. Compare at dusk and day.",
	}[finish]
	add(
		"Record sleeves",
		"sound-" + finish,
		"sleeve",
		title,
		look,
		finish,
		"partly-cloudy",
		"dusk",
		finish === "satin" ? { blur: knob("blur", 2, 0.5, 5, 0.5) } : {},
	)
}
for (const finish of materials) {
	const title = {
		polish: "One tint at two sizes",
		burn: "Local contrast in rain",
		satin: "Satin at two sizes",
	}[finish]
	add(
		"Collections",
		"files-" + finish,
		"files",
		title,
		"Select a name or a small engraving. Does the stronger edge preserve the same tint?",
		finish,
		"rain",
		"day",
		{ edge: knob("small edge", 0.55, 0, 1, 0.05) },
	)
}
add(
	"Intervals",
	"junctions",
	"corners",
	"Shared corners",
	"Four appointments share nine small crosses. Judge how little ink it takes to divide the day.",
	"polish",
	"snow",
	"day",
	{ stroke },
)
add(
	"Intervals",
	"endpoints",
	"ends",
	"Just the endpoints",
	"Two crosses bracket an opening between appointments. Does the line still need a middle?",
	"polish",
	"rain",
	"day",
	{ stroke },
)
add(
	"Intervals",
	"veil",
	"field",
	"A sparse field",
	"A 2 px satin cross every 64 px. Does the moving sky still have room?",
	"satin",
	"partly-cloudy",
	"dawn",
	{ stroke, pitch: knob("spacing", 64, 40, 108, 2) },
)
add(
	"Editions",
	"almanac",
	"weather",
	"Morning almanac",
	"Tap the date. The day owns the sign, while Brahmin carries the forecast and the clock.",
	"burn",
	"partly-cloudy",
	"dawn",
)
add(
	"Editions",
	"letter",
	"letter",
	"Signed in the margin",
	"A letter with a name and a small personal seal.",
	"satin",
	"snow",
	"dusk",
)
add(
	"Editions",
	"label",
	"stamp",
	"Name beneath the seal",
	"A quiet cover. Change the label below the glass to try a different pairing.",
	"polish",
	"clear",
	"dawn",
)
export const CARDS = cards
