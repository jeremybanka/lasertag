import { defineConfig } from "tonnage"

// The README's bundle report. The package root and its foundations carry
// script; the stylesheet exports are CSS, which tonnage does not count, and
// `./foundations/spa` is a capability for SPA's renderer, measured with it.
export default defineConfig({
	platform: `browser`,
	exports: { include: [`.`, `./foundations`] },
	recipes: [
		{
			name: `start screen`,
			entry: `examples/start-screen.tsx`,
			// Its fonts have no loader in a script bundle, and they are not script.
			external: [`overlake/globals.css`],
		},
	],
})
