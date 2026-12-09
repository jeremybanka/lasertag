#!/usr/bin/env node
/**
 * Runs the unit tests against the real services and records their answers
 * with varmint, into `tests/.varmint`. Ordinary test runs only replay them.
 *
 * The switch is set here, inside the process, rather than in the shell, so
 * that it reaches the tests even where the shell's environment does not.
 * The tests run in this process for the same reason.
 *
 * Run with `pnpm test:record`, then review the recordings before committing.
 */
import { globSync } from "node:fs"
import { resolve } from "node:path"
import { run } from "node:test"
import { spec } from "node:test/reporters"

process.env[`RECORD_FIXTURES`] = `1`

const root = resolve(import.meta.dirname, `..`)
const files = globSync(`tests/unit/*.test.ts`, { cwd: root }).map((file) =>
	resolve(root, file),
)

run({ files, isolation: `none` })
	.on(`test:fail`, () => {
		process.exitCode = 1
	})
	.compose(spec)
	.pipe(process.stdout)
