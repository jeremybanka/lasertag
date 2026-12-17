import "../src/globals.css"
import "../stories/stage.css"

import type { Preview } from "@storybook/html-vite"

import { followTheSky } from "../src/follow-the-sky.ts"
import type { SkyBehindOptions } from "../src/sky-behind.ts"
import { paintSkyBehind } from "../src/sky-behind.ts"
import { PALETTE_NAMES } from "../src/palettes.ts"
import type { Daypart, SkyCondition } from "../src/sky.ts"
import {
	DAYPARTS,
	SKIES,
	SKY_CONDITIONS,
	skyDaypart,
	skyPalette,
} from "../src/sky.ts"

/**
 * The part of the day on this computer's clock, in the system's scheme.
 * Without a location the sun rises at seven and sets at seven.
 */
function daypartNow(): Daypart {
	const now = new Date()
	const at = (hour: number) => new Date(now).setHours(hour, 0, 0, 0)
	const scheme = matchMedia(`(prefers-color-scheme: light)`).matches
		? `light`
		: `dark`
	return skyDaypart(scheme, now.getTime(), [{ sunrise: at(7), sunset: at(19) }])
}

/** The live sky, while the toolbar asks for it. */
let stopFollowing: (() => void) | null = null

/**
 * The sky behind the page, painted once and kept while the toolbar asks for
 * it, or while a story asks for it masked to some surfaces with its `sky`
 * parameter.
 */
let skyBehind: (() => void) | null = null
let skyKey = ``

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
		palette: {
			description: `Palette: the sky from the toolbar, the live sky, or a fixed scheme`,
			toolbar: {
				title: `Palette`,
				icon: `contrast`,
				items: [
					{ value: `sky`, title: `sky` },
					{ value: `live`, title: `live sky (asks where you are)` },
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
		skyShows: {
			description: `Where the sky shows: through the surfaces that stand forward, behind the whole page, or nowhere`,
			toolbar: {
				title: `Sky shows`,
				icon: `mirror`,
				items: [
					{ value: `windows`, title: `through forward surfaces` },
					{ value: `page`, title: `behind the whole page` },
					{ value: `off`, title: `nowhere` },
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
		palette: `sky`,
		weather: `cloudy`,
		daypart: `now`,
		skyShows: `windows`,
		typeface: `brahmin`,
	},
	decorators: [
		(Story, context) => {
			const root = document.documentElement
			const masked = context.parameters[`sky`] as SkyBehindOptions | undefined
			const shows = masked ? `masked` : String(context.globals[`skyShows`])
			const sky = shows === `masked` || shows === `page` ? (masked ?? {}) : null
			const key = JSON.stringify(sky)
			if (key !== skyKey) {
				skyBehind?.()
				skyBehind = sky ? paintSkyBehind(sky) : null
				skyKey = key
			}
			// The windows are on by default, so the toolbar only turns them off.
			if (shows === `windows`) delete root.dataset[`skyWindows`]
			else root.dataset[`skyWindows`] = `off`
			// The sky names its palette from the weather and the hour, from the
			// toolbar or, live, from where this computer is.
			const palette = String(context.globals[`palette`] ?? `sky`)
			if (palette === `live`) {
				stopFollowing ??= followTheSky({ locate: true })
				return Story()
			}
			stopFollowing?.()
			stopFollowing = null
			if (palette === `sky`) {
				const weather = String(context.globals[`weather`] ?? `cloudy`)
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
