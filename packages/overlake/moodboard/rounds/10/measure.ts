/**
 * What the moon's colors come to in every sky, and how far the red stands
 * from an error. Run with `node moodboard/rounds/10/measure.ts`.
 */
import { chromaIn } from "../../../scripts/cast.ts"
import { contrast } from "../../../scripts/color.ts"
import type { Palette } from "../../../src/palettes.ts"
import type { SkyPaletteName } from "../../../src/sky.ts"
import { SKIES } from "../../../src/sky.ts"
import { accentIn, fromError, LUNACYCLE, MOON, turned } from "./accent.ts"

const names = Object.keys(SKIES) as SkyPaletteName[]
for (const name of names) {
	const { page } = SKIES[name] as Palette
	console.log(
		name.padEnd(20),
		...Object.entries(MOON).map(([stage, hex]) => {
			const { tile, onTile, fill, onFill, text } = accentIn(hex, name)
			const least = Math.min(
				contrast(tile, onTile) / 4.5,
				contrast(fill, onFill) / 4.5,
				contrast(text, page) / 4.5,
				contrast(tile, page) / 3,
				contrast(fill, page) / 3,
			)
			return `${stage.slice(0, 3)} ${tile} ${fill} ${text} ${chromaIn(fill).toFixed(2)}${least < 1 ? ` FAILS ${least.toFixed(2)}` : ``} |`
		}),
	)
}
console.log(
	`\nThe red's hue, how much color it keeps, and how near it comes to an error`,
)
for (const hue of [33, 20, 14, 8, 0])
	for (const keeps of [1, 0.8, 0.65])
		console.log(
			hue,
			keeps,
			fromError(turned(LUNACYCLE.rubedo, hue, keeps)).toFixed(3),
		)
