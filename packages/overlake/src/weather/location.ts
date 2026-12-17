import type { Daypart, SkyCondition } from "../sky.ts"
import { DAYPARTS, SKY_CONDITIONS, UNKNOWN_SKY } from "../sky.ts"
import type { SkyScene } from "../sky-shader.ts"

/** The sky the nearest `data-palette` names, or the unknown sky. */
export function skySceneAt(element: Element | null): SkyScene {
	const named =
		element?.closest<HTMLElement>(`[data-palette]`)?.dataset[`palette`]
	const [condition, daypart] = parseSky(named)
	return { condition, daypart }
}

/** The condition and daypart a sky palette's name holds, or the unknown sky. */
function parseSky(name: string | undefined): [SkyCondition, Daypart] {
	const daypart = DAYPARTS.find((part) => name?.endsWith(`-${part}`))
	const condition = SKY_CONDITIONS.find(
		(candidate) => name === `${candidate}-${daypart}`,
	)
	if (condition && daypart) return [condition, daypart]
	const light = matchMedia(`(prefers-color-scheme: light)`).matches
	return [UNKNOWN_SKY, light ? `day` : `night`]
}
