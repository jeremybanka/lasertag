/*
 * The phase of the moon, from the date alone: no network and no location. It
 * counts mean months from a known new moon, which is good to within a day.
 */

/** A mean month of the moon, new to new, in days. */
export const SYNODIC_MONTH = 29.53059

const DAY = 24 * 60 * 60 * 1000
/** A new moon to count from: 6 January 2000, 18:14 UTC. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)

/** The eight phases, from new to new, each an eighth of the month. */
export const MOON_PHASES = [
	`new moon`,
	`waxing crescent`,
	`first quarter`,
	`waxing gibbous`,
	`full moon`,
	`waning gibbous`,
	`last quarter`,
	`waning crescent`,
] as const
export type MoonPhase = (typeof MOON_PHASES)[number]

/**
 * The four stages of the alchemists' work, which give the moon its colors:
 * the blackening, the whitening, the yellowing and the reddening.
 */
export const MOON_STAGES = [
	`nigredo`,
	`albedo`,
	`citrinitas`,
	`rubedo`,
] as const
export type MoonStage = (typeof MOON_STAGES)[number]

/**
 * Which stage each phase is. The stages and their order are traditional. No
 * tradition we know of says which phase has which: this is after lunacycle,
 * but for the new moon, which is red there. Here the dark of the moon is in
 * the blackening, so a month goes through the four once and in their order.
 */
export const STAGE_OF_PHASE: Record<MoonPhase, MoonStage> = {
	"new moon": `nigredo`,
	"waxing crescent": `albedo`,
	"first quarter": `citrinitas`,
	"waxing gibbous": `citrinitas`,
	"full moon": `rubedo`,
	"waning gibbous": `rubedo`,
	"last quarter": `nigredo`,
	"waning crescent": `nigredo`,
}

/** How far through its month the moon is at a time: 0 new, 0.5 full. */
export function moonAge(time: number): number {
	const months = (time - NEW_MOON) / DAY / SYNODIC_MONTH
	return months - Math.floor(months)
}

/** The phase at a time. The four named moments are the middles of theirs. */
export function moonPhase(time: number): MoonPhase {
	return MOON_PHASES[Math.round(moonAge(time) * 8) % 8] as MoonPhase
}

/** The stage the moon is in at a time, which is what it colors an accent. */
export function moonStage(time: number): MoonStage {
	return STAGE_OF_PHASE[moonPhase(time)]
}

/** The lit part of the moon at an age, as a path in a circle of radius 1. */
export function moonlitPath(age: number): string {
	const waxing = age < 0.5
	// The light ends along half an ellipse, bowed toward it before the quarter.
	const edge = Math.cos(age * 2 * Math.PI)
	const bow = edge > 0 === waxing ? 0 : 1
	return `M0-1A1 1 0 0 ${waxing ? 1 : 0} 0 1A${Math.abs(edge).toFixed(3)} 1 0 0 ${bow} 0-1Z`
}
