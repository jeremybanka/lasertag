import { defineConfig } from "tonnage"

// The README's bundle report. The package root, the desk and the foundations
// carry script; the stylesheet exports are CSS, which tonnage does not count.
export default defineConfig({
	platform: `browser`,
	// The still skies are pictures, and each is loaded when it is first shown.
	external: [`*.webp`],
	exports: { include: [`.`, `./desk`, `./foundations`] },
	recipes: [
		{
			name: `start screen`,
			entry: `examples/start-screen.tsx`,
			// Its fonts have no loader in a script bundle, and they are not script.
			external: [`overlake/globals.css`],
		},
		{
			name: `a desk`,
			entry: `examples/music-desk.tsx`,
			external: [`overlake/globals.css`],
		},
	],
})
