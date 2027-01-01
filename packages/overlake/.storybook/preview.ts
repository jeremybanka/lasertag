import "../src/globals.css"
import "../stories/stage.css"

import type { Preview } from "@storybook/html-vite"

import type { AccentName } from "../src/accent.ts"
import { ACCENT_HUES } from "../src/accent.ts"
import { followTheAccent, followTheSky } from "../src/follow-the-sky.ts"
import { MOON_STAGES } from "../src/moon.ts"
import type { Daypart, SkyCondition } from "../src/sky.ts"
import { DAYPARTS, SKY_CONDITIONS, skyDaypart, skyPalette } from "../src/sky.ts"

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
/** The accent chosen in the picker, while the toolbar leaves it to that. */
let stopChoosing: (() => void) | null = null

/**
 * What an application would put in its own stylesheet to change the typeface:
 * a family. The weights go with the sizes, and a typeface with fewer of them
 * shows the nearest it has.
 */
const TYPEFACES: Record<string, Record<string, string>> = {
	segnavia: {},
	system: { "--font-family": `system-ui, sans-serif` },
	serif: { "--font-family": `Georgia, "Times New Roman", serif` },
}
const TYPEFACE_TOKENS = [`--font-family`]

const preview: Preview = {
	parameters: {
		layout: `fullscreen`,
		backgrounds: { disable: true },
	},
	globalTypes: {
		palette: {
			description: `Palette: the sky from the toolbar, or the live sky`,
			toolbar: {
				title: `Palette`,
				icon: `contrast`,
				items: [
					{ value: `sky`, title: `sky` },
					{ value: `live`, title: `live sky (asks where you are)` },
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
		accent: {
			description: `The accent: the one chosen in the picker, or one of them`,
			toolbar: {
				title: `Accent`,
				icon: `paintbrush`,
				items: [
					{ value: `chosen`, title: `chosen accent` },
					{ value: `none`, title: `no accent` },
					...MOON_STAGES.map((stage) => ({ value: stage, title: stage })),
					...ACCENT_HUES.map((hue) => ({ value: hue, title: hue })),
				],
				dynamicTitle: true,
			},
		},
		skyShows: {
			description: `The sky through the surfaces that stand forward: moving, still for low power, or not at all`,
			toolbar: {
				title: `Sky shows`,
				icon: `mirror`,
				items: [
					{ value: `windows`, title: `moving sky` },
					{ value: `still`, title: `still sky, low power` },
					{ value: `off`, title: `no sky` },
				],
				dynamicTitle: true,
			},
		},
		grain: {
			description: `Grain on every surface that carries it, or on none`,
			toolbar: {
				title: `Grain`,
				icon: `grid`,
				items: [
					{ value: `on`, title: `grain` },
					{ value: `off`, title: `no grain` },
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
					{ value: `segnavia`, title: `Segnavia` },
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
		accent: `chosen`,
		skyShows: `windows`,
		grain: `on`,
		typeface: `segnavia`,
	},
	decorators: [
		(Story, context) => {
			const root = document.documentElement
			// The windows are on and moving unless the page says otherwise.
			const skyShows = String(context.globals[`skyShows`] ?? `windows`)
			if (skyShows === `windows`) delete root.dataset[`skyWindows`]
			else root.dataset[`skyWindows`] = skyShows
			if (context.globals[`grain`] === `off`) root.dataset[`grain`] = `off`
			else delete root.dataset[`grain`]
			const accent = String(context.globals[`accent`] ?? `chosen`)
			if (accent === `chosen`) stopChoosing ??= followTheAccent()
			else {
				stopChoosing?.()
				stopChoosing = null
				root.dataset[`accent`] = accent satisfies string as AccentName
			}
			// The sky names its palette from the weather and the hour, from the
			// toolbar or, live, from where this computer is.
			const palette = String(context.globals[`palette`] ?? `sky`)
			if (palette === `live`) {
				stopFollowing ??= followTheSky({ locate: true })
				return Story()
			}
			stopFollowing?.()
			stopFollowing = null
			const weather = String(context.globals[`weather`] ?? `cloudy`)
			const daypart = String(context.globals[`daypart`] ?? `now`)
			root.dataset[`palette`] = skyPalette(
				weather as SkyCondition,
				daypart === `now` ? daypartNow() : (daypart as Daypart),
			)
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
