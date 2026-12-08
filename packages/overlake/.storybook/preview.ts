import "../src/globals.css"
import "../stories/stage.css"

import type { Preview } from "@storybook/html-vite"

import { COLORCLOCK } from "../src/colorclock.ts"
import { PALETTE_NAMES } from "../src/palettes.ts"
import type { Daypart, SkyCondition } from "../src/sky.ts"
import {
	DAYPARTS,
	daypartAt,
	SKIES,
	SKY_CONDITIONS,
	skyPalette,
} from "../src/sky.ts"

/**
 * The part of the day on this computer's clock. Storybook does not know where
 * it is, so the sun rises at seven and sets at seven.
 */
function daypartNow(): Daypart {
	const now = new Date()
	const at = (hour: number) => {
		const time = new Date(now)
		time.setHours(hour, 0, 0, 0)
		return time
	}
	return daypartAt(now, { sunrise: at(7), sunset: at(19) })
}

/**
 * What an application would put in its own stylesheet to change the typeface:
 * a family, and the weights that family has for Metro's four.
 */
const TYPEFACES: Record<string, Record<string, string>> = {
	brahmin: {},
	system: {
		"--font-family": `system-ui, sans-serif`,
		"--font-weight-light": `300`,
		"--font-weight-semilight": `300`,
	},
	serif: {
		"--font-family": `Georgia, "Times New Roman", serif`,
		"--font-weight-light": `400`,
		"--font-weight-semilight": `400`,
		"--font-weight-semibold": `700`,
	},
}
const TYPEFACE_TOKENS = [
	`--font-family`,
	`--font-weight-light`,
	`--font-weight-semilight`,
	`--font-weight-normal`,
	`--font-weight-semibold`,
]

const preview: Preview = {
	parameters: {
		layout: `fullscreen`,
		backgrounds: { disable: true },
	},
	globalTypes: {
		accent: {
			description: `Accent hue on the Colorclock`,
			toolbar: {
				title: `Accent`,
				icon: `paintbrush`,
				items: [...COLORCLOCK],
				dynamicTitle: true,
			},
		},
		palette: {
			description: `Palette: the sky, the Colorclock, or a fixed scheme`,
			toolbar: {
				title: `Palette`,
				icon: `contrast`,
				items: [
					`sky`,
					`colorclock`,
					...PALETTE_NAMES.filter((name) => !(name in SKIES)),
				],
				dynamicTitle: true,
			},
		},
		weather: {
			description: `The weather, for the sky palette`,
			toolbar: {
				title: `Weather`,
				icon: `cloud`,
				items: [...SKY_CONDITIONS],
				dynamicTitle: true,
			},
		},
		daypart: {
			description: `The part of the day, for the sky palette`,
			toolbar: {
				title: `Time`,
				icon: `time`,
				items: [
					{ value: `now`, title: `now` },
					...DAYPARTS.map((daypart) => ({ value: daypart, title: daypart })),
				],
				dynamicTitle: true,
			},
		},
		typeface: {
			description: `Typeface, set through --font-family`,
			toolbar: {
				title: `Typeface`,
				icon: `paragraph`,
				items: [
					{ value: `brahmin`, title: `Brahmin` },
					{ value: `system`, title: `System sans` },
					{ value: `serif`, title: `System serif` },
				],
				dynamicTitle: true,
			},
		},
	},
	initialGlobals: {
		accent: `cyan`,
		palette: `sky`,
		weather: `clear`,
		daypart: `now`,
		typeface: `brahmin`,
	},
	decorators: [
		(Story, context) => {
			const root = document.documentElement
			root.dataset[`accent`] = String(context.globals[`accent`] ?? `cyan`)
			// The sky names its palette from the weather and the hour; the
			// Colorclock's hour is the accent.
			const palette = String(context.globals[`palette`] ?? `sky`)
			if (palette === `sky`) {
				const weather = String(context.globals[`weather`] ?? `clear`)
				const daypart = String(context.globals[`daypart`] ?? `now`)
				root.dataset[`palette`] = skyPalette(
					weather as SkyCondition,
					daypart === `now` ? daypartNow() : (daypart as Daypart),
				)
			} else root.dataset[`palette`] = palette
			const typeface = TYPEFACES[String(context.globals[`typeface`])] ?? {}
			for (const token of TYPEFACE_TOKENS) {
				const value = typeface[token]
				if (value === undefined) root.style.removeProperty(token)
				else root.style.setProperty(token, value)
			}
			return Story()
		},
	],
}

export default preview
