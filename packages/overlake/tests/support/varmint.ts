import { resolve } from "node:path"

import type { CacheMode } from "varmint"
import { Squirrel } from "varmint"

/**
 * How every test treats the outside world, decided once. Tests replay what
 * was recorded, and a missing recording fails; `pnpm test:record` calls the
 * real services and writes their answers to `tests/.varmint` for review.
 */
export const VARMINT_MODE: CacheMode =
	process.env[`RECORD_FIXTURES`] === `1` ? `write` : `read`

export const squirrel = new Squirrel(
	VARMINT_MODE,
	resolve(import.meta.dirname, `../.varmint`),
)

/*
 * Replaying, nothing may reach the network: anything that tries is a test
 * that forgot to go through a recording.
 */
if (VARMINT_MODE === `read`) {
	globalThis.fetch = (input) =>
		Promise.reject(
			new Error(
				`A test tried to fetch ${String(input)}; wrap the call with varmint.`,
			),
		)
}
