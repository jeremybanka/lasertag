import "../src/globals.css"
import "../stories/stage.css"

import type { Preview } from "@storybook/react-vite"

import { COLORCLOCK } from "../src/colorclock.ts"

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
	initialGlobals: { accent: `cyan`, typeface: `brahmin` },
	decorators: [
		(Story, context) => {
			const root = document.documentElement
			root.dataset[`accent`] = String(context.globals[`accent`] ?? `cyan`)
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
