import { defineConfig } from "tonnage"

// The README's bundle report. Only the package root carries script; the
// stylesheet exports are CSS, which tonnage does not count.
export default defineConfig({
	platform: `browser`,
	exports: { include: [`.`] },
	recipes: [
		{
			name: `start screen`,
			entry: `examples/start-screen.tsx`,
			// Its fonts have no loader in a script bundle, and they are not script.
			external: [`overlake/globals.css`],
		},
	],
})
