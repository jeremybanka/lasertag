/**
 * What of a name its sigil is drawn from: capitals do not count, nor does any
 * space at its ends or beyond one between its words. `John  Smith` is
 * `john smith`.
 */
export function condensedName(name: string): string {
	// Up and then down again, so that ß and ss, or σ and ς, are one letter.
	return name
		.toUpperCase()
		.toLowerCase()
		.replaceAll(`ς`, `σ`)
		.normalize()
		.trim()
		.replace(/\s+/g, ` `)
}

/**
 * Whatever has a sigil: a person or a document. The sigil is drawn from the
 * `alias` if there is one, and from the name if not.
 */
export type SigilOwner = { name: string; alias?: string | undefined }

/**
 * It, under a new name. The old one is kept as its alias, so its sigil stays
 * as it was, and an alias it had already is left alone. Call it when a new
 * name is saved, not at every key.
 *
 * `SigilAlias` offers the new sigil. To take it, drop the alias.
 */
export function renamed<Named extends SigilOwner>(
	it: Named,
	name: string,
): Named & SigilOwner {
	const alias = it.alias ?? it.name
	const kept = condensedName(alias)
	const isNeeded = kept !== `` && kept !== condensedName(name)
	return { ...it, name, alias: isNeeded ? alias : undefined }
}
