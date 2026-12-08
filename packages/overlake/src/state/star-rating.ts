import { atomFamily } from "atom.io"

/**
 * The rating a `StarRating` holds, in stars, or `null` before anyone has
 * rated, when the picker shows its `defaultValue`. Keyed by the rating's
 * name or its own id.
 */
export const starRatingAtoms = atomFamily<number | null, string>({
	key: `overlakeStarRating`,
	default: null,
})
