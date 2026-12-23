import type { Stage } from "./accent.ts"

/** A mean month of the moon, in days. */
export const SYNODIC = 29.53059
/** A new moon, 6 January 2000 at 18:14 UTC, to count from. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

/** How far through its month the moon is, from 0 at new to 1 at new again. */
export function moonAt(time: number): number {
	const months = (time - NEW_MOON) / 86_400_000 / SYNODIC
	return months - Math.floor(months)
}

export const PHASES = [
	`new moon`,
	`waxing crescent`,
	`first quarter`,
	`waxing gibbous`,
	`full moon`,
	`waning gibbous`,
	`last quarter`,
	`waning crescent`,
] as const
export type Phase = (typeof PHASES)[number]

/** The phase, each an eighth of the month with its own moment in the middle. */
export function phaseAt(age: number): Phase {
	return PHASES[Math.round(age * 8) % 8] as Phase
}

/**
 * Which phases each stage has. `even` gives the new moon to the blue that
 * follows it, so that each has two phases, a week, and they go round in
 * order. `lunacycle` has it red, between the grey and the blue.
 */
export function stageOf(phase: Phase, order: `even` | `lunacycle`): Stage {
	switch (phase) {
		case `new moon`:
			return order === `even` ? `albedo` : `rubedo`
		case `waxing crescent`:
			return `albedo`
		case `first quarter`:
		case `waxing gibbous`:
			return `citrinitas`
		case `full moon`:
		case `waning gibbous`:
			return `rubedo`
		case `last quarter`:
		case `waning crescent`:
			return `nigredo`
	}
}

/** The lit part of the moon at an age, as a path in a circle of radius 1. */
export function litPath(age: number): string {
	const waxing = age < 0.5
	// The edge of the light is half an ellipse, as wide as the light is not.
	const edge = Math.cos(age * 2 * Math.PI)
	const side = waxing ? 1 : 0
	const bulge = edge > 0 === waxing ? 0 : 1
	return `M0-1A1 1 0 0 ${side} 0 1A${Math.abs(edge).toFixed(3)} 1 0 0 ${bulge} 0-1Z`
}
