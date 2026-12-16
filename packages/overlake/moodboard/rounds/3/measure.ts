import { sigilPattern, sigilSeed } from "../../../src/sigils.ts"
import { variants } from "./match.ts"

// A repeat means an additional ID with an identical binary image. Count
// every cell, independently of the size at which a screen displays it.
const ids = Array.from({ length: 4096 }, (_, i) => "sheet-" + i)
const seeds = ids.map(sigilSeed)
if (new Set(seeds).size !== ids.length) throw new Error("Repeated input seed")
for (const { cells, ink } of variants) {
	const seen = new Map<string, string>()
	let example = ""
	for (const [index, seed] of seeds.entries()) {
		const shape = sigilPattern({ seed, cells, ink })
		const key = shape.cells.flat().map(Number).join("")
		const previous = seen.get(key)
		if (previous && !example) example = previous + " and " + ids[index]
		seen.set(key, ids[index]!)
	}
	console.log({
		cells,
		ink,
		total: ids.length,
		repeats: ids.length - seen.size,
		example,
	})
}
