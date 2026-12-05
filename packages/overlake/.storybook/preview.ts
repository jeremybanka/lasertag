import "../src/globals.css"
import "../stories/stage.css"

import type { Preview } from "@storybook/react-vite"

import { COLORCLOCK } from "../src/colorclock.ts"
import { PALETTE_NAMES } from "../src/palettes.ts"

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
			description: `Palette: the Colorclock, or a fixed scheme`,
			toolbar: {
				title: `Palette`,
				icon: `contrast`,
				items: [`colorclock`, ...PALETTE_NAMES],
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
		palette: `colorclock`,
		typeface: `brahmin`,
	},
	decorators: [
		(Story, context) => {
			const root = document.documentElement
			root.dataset[`accent`] = String(context.globals[`accent`] ?? `cyan`)
			// With no palette set, the Colorclock and its accent are in charge.
			const palette = String(context.globals[`palette`] ?? `colorclock`)
			if (palette === `colorclock`) delete root.dataset[`palette`]
			else root.dataset[`palette`] = palette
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
