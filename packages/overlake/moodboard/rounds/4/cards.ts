import { rect } from "../../geometry.ts"
import type { Card, Knob, Settings } from "../../scene.ts"
import { mount, sketch } from "./study.ts"

type Layout =
	| "key"
	| "twins"
	| "scales"
	| "date"
	| "field"
	| "rule"
	| "pair"
	| "weights"
	| "counter"
	| "alphabet"
	| "hours"
export type Finish = "ink" | "decal" | "polished" | "satin"
export type Study = Card & {
	layout: Layout
	finish: Finish
	strip: [number, number]
}
const cards: Study[] = []
function dial(
	label: string,
	min: number,
	max: number,
	value: number,
	step = 0.01,
): Knob {
	return { label, min, max, value, step }
}
function add(
	suit: string,
	layout: Layout,
	id: string,
	title: string,
	look: string,
	strip: [number, number],
	knobs: Record<string, Knob>,
	finish: Finish = "ink",
	condition: Settings["condition"] = "partly-cloudy",
	daypart: Settings["daypart"] = "dawn",
) {
	const study: Study = {
		id,
		suit,
		layout,
		title,
		look,
		strip,
		finish,
		start: { condition, daypart, grain: "both", depth: "deep", seed: 3 },
		knobs: { ...knobs, grain: dial("grain", 0, 2.5, 1.6, 0.05) },
		openings: (view) =>
			layout === "rule" && finish !== "ink"
				? [rect(view, 0, 0.425, 1, 0.575)]
				: [rect(view, strip[0], 0, strip[0] + strip[1], 1)],
		mount: (settings, parent) => mount(study, settings, parent),
		sketch: (settings) => sketch(study, settings),
	}
	cards.push(study)
}
const cuts = { radius: dial("cut radius", 0.25, 0.68, 0.49) }
add(
	"Identity",
	"key",
	"key",
	"One UUID at four sizes",
	"Paste a UUID or draw another. The reader samples the large mark before it shrinks.",
	[0.9, 0.1],
	cuts,
)
add(
	"Identity",
	"twins",
	"twins",
	"Two keys, one silhouette",
	"These UUIDs have the same coarse pattern. Vary the cuts and compare their interiors.",
	[0.47, 0.06],
	cuts,
	"ink",
	"rain",
	"day",
)
for (const finish of ["decal", "polished", "satin"] as const) {
	const satin = finish === "satin"
	add(
		"Contrast",
		"scales",
		"scale-" + finish,
		{ decal: "Matte decals", polished: "Polished cuts", satin: "Satin glass" }[
			finish
		],
		"Read across from faint to strong. Values at left give each column’s opacity.",
		[0.38, 0.56],
		{
			small: dial("small", 0.15, 0.85, satin ? 0.3 : 0.44),
			large: dial("large", 0.05, 0.45, satin ? 0.1 : 0.2),
			...(satin ? { blur: dial("blur", 0.5, 6, 2, 0.5) } : {}),
		},
		finish,
		"rain",
		"day",
	)
}
for (const finish of ["decal", "polished"] as const) {
	add(
		"Contrast",
		"date",
		"date-" + finish,
		finish === "decal" ? "The date in matte" : "The date in polish",
		"Tap the date to advance a day. Compare the large daily sign with its place in the week.",
		[0.47, 0.46],
		{
			small: dial("week", 0.1, 0.9, 0.48),
			large: dial("today", 0.05, 0.5, 0.15),
			...cuts,
		},
		finish,
		"rain",
		"dusk",
	)
}
for (const layout of ["field", "rule"] as const) {
	for (const [i, finish] of (["ink", "satin", "decal"] as const).entries()) {
		const field = layout === "field"
		const ink = finish === "ink"
		const label = ["Ink", "Satin", "Decal"][i]
		add(
			"Plus signs",
			layout,
			layout + "-" + finish,
			label + (field ? " pattern" : " separator"),
			field
				? "Vary the stroke and spacing. Where do individual crosses become a texture?"
				: "Can a line of crosses separate two appointments without competing with the time?",
			field ? [0.46, 0.47] : ink ? [0.68, 0.25] : [0, 1],
			{
				weight: dial("stroke", 0.5, 8, [1.25, 3, 5][i]!, 0.25),
				pitch: dial("spacing", 22, 84, field ? 47 : 38, 1),
				contrast: dial(
					"contrast",
					0.04,
					0.9,
					ink ? 0.36 : finish === "satin" ? 0.18 : 0.28,
				),
			},
			finish,
			field ? "partly-cloudy" : "rain",
			field ? "dawn" : "day",
		)
	}
}
const weight = { weight: dial("weight", 200, 800, 400, 5) }
add(
	"Sinko",
	"pair",
	"sinko",
	"Grid and Melt",
	"Type a word to compare the square and softened outlines at the same weight.",
	[0.83, 0.11],
	weight,
)
add(
	"Sinko",
	"weights",
	"weights",
	"Weight in motion",
	"The middle weights move. The thinnest and heaviest readings stay fixed for comparison.",
	[0.81, 0.12],
	{
		light: dial("lighter", 225, 575, 375, 5),
		heavy: dial("heavier", 425, 775, 600, 5),
	},
	"ink",
	"cloudy",
	"day",
)
add(
	"Sinko",
	"counter",
	"counter",
	"The counter test",
	"Check e, a, 8 and 6 at three sizes. Watch the gaps in rn and the joins in m.",
	[0.88, 0.06],
	weight,
	"ink",
	"clear",
	"dusk",
)
add(
	"Sinko",
	"alphabet",
	"alphabet",
	"The character set",
	"Compare capitals, lowercase and figures. Drag the weight and watch the diagonal joins.",
	[0.79, 0.14],
	weight,
	"ink",
	"snow",
	"day",
)
add(
	"Sinko",
	"hours",
	"hours",
	"First light",
	"A departure board in Sinko Melt. Compare the time, place and identifying sign.",
	[0.56, 0.37],
	{ ...weight, contrast: dial("polish", 0.05, 0.5, 0.2) },
	"polished",
	"partly-cloudy",
	"dawn",
)
export const CARDS = cards
