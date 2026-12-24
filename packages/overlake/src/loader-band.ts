import { dartAt, snap } from "./loader-motion.ts"
import { clamp, hash } from "./random.ts"

/** How many cells it is from top to bottom. */
export const BAND_ROWS = 5

/** What four columns can be: a broken rail, posts, and what they hold up. */
const KINDS = 5
const isLit = (place: number, up: number, kind: number): boolean => {
	if (up === 0) return kind !== 4 || place === 0
	if (up === 1) return place === 0 && kind < 3
	return (
		(kind === 0 && place < 3) ||
		(kind === 1 && place === 0) ||
		(kind === 4 && place === 2)
	)
}

/**
 * Whether a cell is left when it is cut down. All of the rail is, and about
 * half of the posts, and nothing that they hold up.
 */
const stays = (far: number, up: number): boolean =>
	up === 0 || (up === 1 && hash(far, up, 11) < 0.53)

/** Four columns, that change together. */
type Bay = {
	was: number
	is: number
	wasCut: boolean
	isCut: boolean
	/** How long ago it began to change, in seconds. */
	past: number
}
/** How long a cell takes to change, and how much later the last one starts. */
const [MELTS, RAGGED] = [0.75, 0.25]
/** How long one beat is, and how long after the first knock the second is. */
const [BEAT, KNOCK] = [1.25, 0.3]
/** How much of it changes at the first knock. At the second it is half that. */
const CHANGES = 0.2

/**
 * One wide figure. While it is wanted, a little of it changes at each beat of
 * a calm heart. When it is not, whatever it has become is cut down, and stays
 * so until it is wanted again.
 */
export function bandOf(isWanted: boolean) {
	const bays: Bay[] = []
	let [clock, knocks, was] = [9, 0, isWanted]
	/** Changes one, unless it is not yet done with its last change. */
	const turn = (bay: Bay, kind: number, isCut: boolean): void => {
		if (bay.past < MELTS + RAGGED) return
		;[bay.was, bay.wasCut] = [bay.is, bay.isCut]
		;[bay.is, bay.isCut, bay.past] = [kind, isCut, 0]
	}
	return {
		/** Goes on, for so many columns from the middle. Whether it is moving. */
		step(seconds: number, wanted: boolean, columns: number): boolean {
			const count = Math.max(1, Math.ceil(columns / 4))
			bays.length = Math.min(bays.length, count)
			for (let n = bays.length; n < count; n++) {
				const kind = Math.floor(hash(n, 0, 4) * KINDS)
				bays.push({
					was: kind,
					is: kind,
					wasCut: !wanted,
					isCut: !wanted,
					past: 9,
				})
			}
			for (const bay of bays) bay.past += seconds
			if (wanted !== was) [was, clock] = [wanted, 0]
			clock += seconds
			bays.forEach((bay, n) => {
				// It fills out from the middle, and is cut down from its ends in.
				const late = wanted ? dartAt(n / count) * 0.3 : (1 - n / count) * 0.7
				if (bay.isCut === wanted && clock > late) turn(bay, bay.is, !wanted)
			})
			const beats = clock - 1.3
			const knock =
				Math.floor(beats / BEAT) * 2 + (beats % BEAT > KNOCK ? 1 : 0)
			if (wanted && beats > 0 && knock !== knocks) {
				knocks = knock
				const share = CHANGES * (knock % 2 === 0 ? 1 : 0.5)
				const sure = Math.floor(hash(knock, 3, 7) * count)
				bays.forEach((bay, n) => {
					if (n !== sure && hash(n, knock, 8) > share) return
					const by = 1 + Math.floor(hash(n, knock, 9) * (KINDS - 1))
					turn(bay, (bay.is + by) % KINDS, false)
				})
			}
			return (
				wanted ||
				bays.some((bay) => !bay.isCut || bay.past < MELTS + RAGGED + 0.1)
			)
		},
		/** How full a cell is, so many along from the middle and up from it. */
		full(far: number, up: number): number {
			const bay = bays[far >> 2]
			if (!bay) return 0
			const place = far % 4
			const before =
				isLit(place, up, bay.was) && (!bay.wasCut || stays(far, up))
			const now = isLit(place, up, bay.is) && (!bay.isCut || stays(far, up))
			const past = clamp((bay.past - hash(far, up, 6) * RAGGED) / MELTS)
			if (before && now)
				return bay.was === bay.is ? 1 : 1 - 0.3 * Math.sin(Math.PI * past)
			if (before) return 1 - snap(past, 2)
			return now ? snap(past, 2) : 0
		},
	}
}
