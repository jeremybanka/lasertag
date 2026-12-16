import { variants } from "./match.ts"
import { rect } from "../../geometry.ts"
import type { Card, Knob } from "../../scene.ts"
import { sketch } from "./sketch.ts"
import { mountStudy } from "./study.ts"

type Layout =
	| "match"
	| "files"
	| "people"
	| "question"
	| "pins"
	| "clock"
	| "trail"
export type Finish = "clear" | "polish" | "frost" | "paper"
export type Fir = "single" | "stand" | "bough" | "margin"
export type Study = Card & {
	layout: Layout
	finish: Finish
	fir?: Fir
	strip: [left: number, width: number]
	cells: number
	ink: number
	variant?: number
}

const dial = (
	label: string,
	value: number,
	min: number,
	max: number,
	step = 0.01,
): Knob => ({ label, value, min, max, step })
const grain = dial("grain", 1, 0.2, 2)
const depth = (value: number) => dial("contrast", value, 0, 0.5)
const scale = (value: number) => dial("size", value, 24, 60, 2)

type Choice = Pick<Study, "layout" | "id" | "title" | "look"> &
	Partial<Pick<Study, "fir" | "finish" | "cells" | "ink" | "variant">> & {
		sky: [Card["start"]["condition"], Card["start"]["daypart"]]
		knobs: Record<string, Knob>
	}

function study(suit: string, options: Choice): Study {
	const {
		sky: [condition, daypart],
		...details
	} = options
	const strip: Study["strip"] =
		details.layout === "clock"
			? [0.52, 0.36]
			: details.layout === "people"
				? [0.48, 0.065]
				: details.fir === "margin"
					? [0.54, 0.08]
					: [0.59, 0.32]
	const card: Study = {
		suit,
		strip,
		cells: 15,
		ink: 0.3,
		finish: "polish",
		...details,
		start: { condition, daypart, seed: 3, grain: "both", depth: "deep" },
		openings: (view) => [rect(view, strip[0], 0, strip[0] + strip[1], 1)],
		mount: (settings, parent) => mountStudy(card, settings, parent),
		sketch: (settings) => sketch(card, settings),
	}
	return card
}

const documents = (id: string, title: string, look: string, size: number) =>
	study("Recognition", {
		id,
		title,
		look,
		layout: "files",
		sky: ["rain", "day"],
		knobs: { size: scale(size), grain },
	})
const clock = (
	finish: Finish,
	id: string,
	title: string,
	look: string,
	cells = 27,
) =>
	study("Glass", {
		id,
		title,
		look,
		layout: "clock",
		finish,
		cells,
		sky: ["rain", "dusk"],
		knobs:
			finish === "clear"
				? { grain }
				: { contrast: depth(finish === "frost" ? 0.11 : 0.19), grain },
	})
const tree = (fir: Fir, title: string, look: string) =>
	study("Douglas firs", {
		id: "fir-" + fir,
		layout: "trail",
		fir,
		title,
		look,
		finish: fir === "margin" ? "paper" : "polish",
		sky: ["partly-cloudy", "dawn"],
		knobs: {
			boughs: dial("boughs", 0.92, 0.2, 1),
			contrast: depth(fir === "margin" ? 0.13 : 0.21),
			grain,
		},
	})

export const CARDS: Study[] = [
	documents(
		"sheets",
		"The open sheet",
		"Pick a file. Can you match the mark on the glass to its row?",
		44,
	),
	documents(
		"compact",
		"At list size",
		"The same files at 26 px. Can you still tell the three proofs apart?",
		26,
	),
	study("Recognition", {
		id: "senders",
		layout: "people",
		title: "Two Wrens",
		look: "Switch conversations. Does the sign help you spot who wrote each message?",
		sky: ["cloudy", "dawn"],
		knobs: { size: scale(40), grain },
	}),
	study("Recognition", {
		id: "confirm",
		layout: "question",
		title: "Before you archive",
		look: "Choose a sheet, then archive or keep it. Is its small mark a useful check?",
		sky: ["partly-cloudy", "dusk"],
		knobs: { size: scale(34), grain },
	}),
	study("Recognition", {
		id: "pinned",
		layout: "pins",
		title: "Three pinned sheets",
		look: "Open another proof from the corner. Can you get back by its sign alone?",
		sky: ["rain", "day"],
		knobs: { size: scale(48), contrast: depth(0.34), grain },
	}),
	...variants.map(({ cells, ink, title }, variant) =>
		study("Matching", {
			id: "match-" + (variant + 1),
			title,
			layout: "match",
			cells,
			ink,
			variant,
			look: `Find the mark on the glass among six small ones. Is the ${cells}-cell shape easy to pick out?`,
			sky: ["rain", "day"],
			knobs: { size: scale(28), grain },
		}),
	),
	clock(
		"clear",
		"wiped",
		"Just the grain",
		"Only the grain is cleared. Can you read the day’s sign through the rain?",
	),
	clock(
		"polish",
		"polished",
		"A polished edge",
		"The same cut catches light along its lip. Does the glass still feel transparent?",
	),
	clock(
		"frost",
		"satin",
		"Satin glass",
		"A little diffusion and light. Does it hold up better against moving drops?",
	),
	clock(
		"polish",
		"fine",
		"A finer cut",
		"Does the 49-cell cut work here? Tap the date to try another day.",
		49,
	),
	tree(
		"single",
		"A single crown",
		"The foot disappears below the sill. Does one tree feel like a decal?",
	),
	tree(
		"stand",
		"A stand of three",
		"Three overlapping crowns run off the glass. Is the grouping stronger?",
	),
	tree(
		"bough",
		"Close to the branch",
		"Move in until only the boughs cross the corner. Does it still read as a fir?",
	),
	tree(
		"margin",
		"On the paper",
		"The branches are printed beside a clear skylight. Which surface suits them?",
	),
]
