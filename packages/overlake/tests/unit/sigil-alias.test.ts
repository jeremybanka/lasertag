// cspell:ignore Lindqvist STRASSE Straße ΟΔΟΣ Οδοσ JOSÉ
import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { condensedName, renamed } from "../../src/sigil-alias.ts"
import { sigilSeed } from "../../src/sigils.ts"

void describe(`the name a sigil is drawn from`, () => {
	void test(`has no capitals, and one space between its words`, () => {
		assert.equal(condensedName(`  John \t\u00a0 SMITH\n`), `john smith`)
		for (const same of [`john smith`, `JOHN SMITH`, ` John   Smith `])
			assert.equal(sigilSeed(same), sigilSeed(`John Smith`))
		assert.notEqual(sigilSeed(`John Smithson`), sigilSeed(`John Smith`))
	})
	void test(`is one name however its letters are written`, () => {
		assert.equal(condensedName(`STRASSE`), condensedName(`Straße`))
		assert.equal(condensedName(`ΟΔΟΣ`), condensedName(`Οδοσ`))
		assert.equal(condensedName(`Jose\u0301`), condensedName(`JOSÉ`))
	})
})

void describe(`a new name`, () => {
	const ana = { id: 7, name: `Ana Ferreira` }
	const married = renamed(ana, `Ana Lindqvist`)
	void test(`keeps the old one as the alias, and all else`, () => {
		assert.deepEqual(married, {
			id: 7,
			name: `Ana Lindqvist`,
			alias: `Ana Ferreira`,
		})
	})
	void test(`leaves an alias alone that was there already`, () => {
		assert.equal(renamed(married, `Ana Holm`).alias, `Ana Ferreira`)
	})
	void test(`needs no alias if its sigil would be the same`, () => {
		assert.equal(renamed(ana, `ANA  Ferreira`).alias, undefined)
		assert.equal(renamed(married, `Ana Ferreira`).alias, undefined)
		assert.equal(renamed({ name: `` }, `Ana Ferreira`).alias, undefined)
	})
})
