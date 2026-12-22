import { atomFamily } from "atom.io"

/**
 * The four faces of a live tile.
 *
 * - `expanded`: the artwork fills the tile.
 * - `semiexpanded`: the title block slides down over the top of the artwork.
 * - `collapsed`: the title block covers the tile.
 * - `flipped`: the tile has turned over to show its message.
 */
export type LiveTileState =
	| `expanded`
	| `semiexpanded`
	| `collapsed`
	| `flipped`

export type LiveTileFace = {
	state: LiveTileState
	previous: LiveTileState
	/** How many pictures have been shown before this one. */
	picture: number
}

export const liveTileAtoms = atomFamily<LiveTileFace, string>({
	key: `overlakeLiveTile`,
	default: { state: `expanded`, previous: `expanded`, picture: 0 },
})

/**
 * The live tiles' state machine: one step of a tile's cycle. A tile with
 * several `pictures` shows each of them before its title comes over.
 */
export function nextLiveTileFace(
	face: LiveTileFace,
	canFlip: boolean,
	pictures = 1,
): LiveTileFace {
	const previous = face.state
	const { picture } = face
	switch (face.state) {
		case `expanded`:
			if ((picture + 1) % pictures !== 0) {
				return { state: `expanded`, previous, picture: picture + 1 }
			}
			return {
				state: canFlip && Math.random() < 0.5 ? `flipped` : `semiexpanded`,
				previous,
				picture,
			}
		case `semiexpanded`:
			return { state: `collapsed`, previous, picture }
		case `collapsed`:
		case `flipped`:
			return { state: `expanded`, previous, picture: picture + 1 }
	}
}

/*
 * The live tiles' scheduler. One timer serves every tile on the page. It
 * first fires 2.5 seconds after the first tile enlists, then at a random
 * interval of 100 to 3000 milliseconds. Each tick advances one tile, and that
 * tile then sits out the next three ticks.
 */
const FIRST_TICK = 2500
const COOL_DOWN_TICKS = 3

type Enlisted = { advance: () => void; resting: number }
const pool = new Set<Enlisted>()
let timer: ReturnType<typeof setTimeout> | undefined

function tick(): void {
	const ready = [...pool].filter((tile) => tile.resting === 0)
	for (const tile of pool) {
		if (tile.resting > 0) tile.resting--
	}
	const chosen = ready[Math.floor(Math.random() * ready.length)]
	if (chosen) {
		chosen.resting = COOL_DOWN_TICKS
		chosen.advance()
	}
	timer = setTimeout(tick, (1 + Math.floor(Math.random() * 30)) * 100)
}

/** Add a tile to the shared schedule. Returns the function that removes it. */
export function enlistLiveTile(advance: () => void): () => void {
	const tile: Enlisted = { advance, resting: 0 }
	pool.add(tile)
	if (pool.size === 1) timer = setTimeout(tick, FIRST_TICK)
	return () => {
		pool.delete(tile)
		if (pool.size === 0) clearTimeout(timer)
	}
}
