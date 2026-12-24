import assert from "node:assert/strict"
import { describe, test } from "node:test"

import * as library from "../../src/icon-library.ts"
import type { IconName } from "../../src/icons.ts"
import { ICON_PATHS, iconPath, registerIcons } from "../../src/icons.ts"

/** Nothing here tells TypeScript of the names, which an application would. */
const named = (name: string): string => iconPath(name as IconName)

void describe(`icons`, () => {
	void test(`are strokes from one point to another, each begun with a move`, () => {
		for (const [name, path] of Object.entries(ICON_PATHS))
			assert.match(path, /^M[\d .\-MmLlHhVvAaCcSsZz]+$/, name)
	})
	void test(`are in order, and no two are the same`, () => {
		const names = Object.keys(ICON_PATHS)
		assert.deepEqual(names, names.toSorted())
		assert.equal(new Set(Object.values(ICON_PATHS)).size, names.length)
	})
})

void describe(`the icon library`, () => {
	void test(`is of strokes, each begun with a move`, () => {
		for (const [name, path] of Object.entries(library))
			assert.match(path, /^M[\d .\-MmLlHhVvAaCcSsZz]+$/, name)
	})
	void test(`repeats neither itself nor an icon that is always there`, () => {
		const paths = Object.values({ ...ICON_PATHS, ...library })
		assert.equal(
			paths.length,
			Object.keys(ICON_PATHS).length + Object.keys(library).length,
		)
		assert.equal(new Set(paths).size, paths.length)
	})
})

void describe(`an application's icons`, () => {
	void test(`go by their names once they are registered`, () => {
		assert.throws(() => named(`kite`), /no icon named "kite"/)
		assert.deepEqual(registerIcons({ kite: `M13 3l8 8-8 12-8-12z` }), {
			kite: `M13 3l8 8-8 12-8-12z`,
		})
		assert.equal(named(`kite`), `M13 3l8 8-8 12-8-12z`)
		assert.equal(named(`add`), ICON_PATHS.add)
	})
	void test(`take the place of ours of the same name`, () => {
		registerIcons({ back: `M4 13h18` })
		assert.equal(named(`back`), `M4 13h18`)
	})
})
