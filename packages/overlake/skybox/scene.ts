import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import type { SkyPaletteName } from "../src/sky.ts"
import type { SkyScene } from "../src/sky-shader.ts"

export const scenes = SKY_CONDITIONS.flatMap((condition) =>
	DAYPARTS.map((daypart) => ({ condition, daypart })),
)

// Preserve the links and draw calls from the four original studies.
const studies = {
	rain: "rain-day",
	snow: "snow-day",
	dawn: "partly-cloudy-dawn",
	dusk: "partly-cloudy-dusk",
} as const satisfies Record<string, SkyPaletteName>

export type Sky = SkyScene | SkyPaletteName | keyof typeof studies
const palettes = new Map<string, SkyScene>()
for (const scene of scenes) {
	palettes.set(skyPalette(scene.condition, scene.daypart), scene)
}
for (const [key, name] of Object.entries(studies))
	palettes.set(key, palettes.get(name)!)

export function sceneFor(value: string | SkyScene) {
	if (typeof value !== "string") return value
	return palettes.get(value) ?? palettes.get("rain-day")!
}
