import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"

/*
 * Node does not run `.tsx`, and what is tested here is not drawn. An
 * application's state imports `overlake/desk`, which has components in it too:
 * each of those is here in name only.
 */
registerHooks({
	load: (url, context, next) => {
		if (!url.endsWith(`.tsx`)) return next(url, context)
		const text = readFileSync(new URL(url), `utf8`)
		const names = [...text.matchAll(/^export (?:const|function) (\w+)/gm)]
		return {
			format: `module`,
			shortCircuit: true,
			source: names.map(([, name]) => `export const ${name} = null`).join(`\n`),
		}
	},
})
