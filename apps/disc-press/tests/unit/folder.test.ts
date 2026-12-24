import assert from "node:assert/strict"
import { test } from "node:test"

import { folderFault } from "../../src/model/folder.ts"

const fault = (...paths: string[]): string | undefined =>
	folderFault(paths.map((path) => ({ path, bytes: 1, changed: 0 })))

test(`a folder with names that a disc keeps is let through`, () => {
	assert.equal(
		fault(
			`autorun.inf`,
			`Setup.exe`,
			`Data/Long Folder Name/D\u00e9j\u00e0 vu \u65e5\u672c.txt`,
			`Data/.hidden`,
			`${`n`.repeat(99)}.txt`,
		),
		undefined,
	)
})

test(`a name that the image would have changed is said, not changed`, () => {
	assert.match(fault()!, /nothing in it/)
	assert.match(fault(`${`n`.repeat(100)}.txt`)!, /103 letters/)
	for (const name of [`what?.txt`, `semi;colon`, `a:b`, `end.`, `end `, `a\\b`])
		assert.match(fault(`Data/${name}`)!, /cannot have this name/, name)
	assert.match(fault(`Readme.txt`, `README.TXT`)!, /by its capitals/)
	assert.match(fault(Array(60).fill(`deep`).join(`/`))!, /too many folders/)
	assert.match(
		folderFault([{ path: `film.avi`, bytes: 2 ** 32, changed: 0 }])!,
		/4 GB at most/,
	)
})

test(`a path cannot lead out of the folder`, () => {
	for (const path of [
		`../out`,
		`a/../../out`,
		`/etc/passwd`,
		`./a`,
		`a//b`,
		``,
	])
		assert.notEqual(fault(path), undefined, path)
})
