import { sigilPattern, sigilSeed } from "../../../src/sigils.ts"
import { hash } from "../../../src/random.ts"

export const variants = [
	{ cells: 13, ink: 0.3, title: "Coarse" },
	{ cells: 13, ink: 0.55, title: "Coarse, worn edges" },
	{ cells: 17, ink: 0.55, title: "Four more cells" },
] as const

// Keep the same targets and alternatives across treatments. Pick five near
// neighbors by average fraction of changed cells, excluding exact ties.
const targets = [6, 21, 38, 64, 83]
let trials: number[][] | undefined
function neighbors() {
	const corpus = Array.from({ length: 96 }, (_, number) =>
		variants.map(({ cells, ink }) =>
			sigilPattern({
				seed: sigilSeed("sheet-" + number),
				cells,
				ink,
			}).cells.flat(),
		),
	)
	return targets.map((id) =>
		corpus
			.map((patterns, n) => {
				const distances = patterns.map((pattern, i) => {
					const target = corpus[id]![i]!
					return (
						pattern.filter((value, j) => value !== target[j]).length /
						pattern.length
					)
				})
				return {
					n,
					score: distances.includes(0)
						? Infinity
						: distances.reduce((a, b) => a + b, 0),
				}
			})
			.sort((a, b) => a.score - b.score)
			.slice(0, 5)
			.map(({ n }) => n),
	)
}

export const count = targets.length
export function trial(index: number, variant: number) {
	trials ??= neighbors()
	const target = targets[index]!
	const choices = [...trials[index]!, target].sort(
		(a, b) => hash(a, index, variant) - hash(b, index, variant),
	)
	return { target, choices }
}
