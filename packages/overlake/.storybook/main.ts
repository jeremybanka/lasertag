import { dirname, join, resolve } from "node:path"

import spa from "@atom.io/spa/vite"
import type { StorybookConfig } from "@storybook/html-vite"
import { mergeConfig } from "vite"

/**
 * Resolve the absolute path of a package.
 * Needed in a monorepo, where addons are hoisted away from the config.
 */
function getAbsolutePath(value: string): string {
	return dirname(resolve(join(`node_modules`, value, `package.json`)))
}

const config: StorybookConfig = {
	stories: [`../stories/**/*.stories.ts`],
	addons: [getAbsolutePath(`@storybook/addon-docs`)],
	core: { disableTelemetry: true },
	framework: {
		name: getAbsolutePath(`@storybook/html-vite`),
		options: {},
	},
	// Every `.tsx` file in this package is an SPA view; the stories mount them
	// with SPA's own `stage`, through `stories/SpaStage.ts`.
	viteFinal: (cfg) =>
		mergeConfig(cfg, {
			plugins: [
				spa({
					include: /\/packages\/overlake\/(src|stories|templates)\/.*\.tsx$/,
				}),
			],
		}),
}
export default config
