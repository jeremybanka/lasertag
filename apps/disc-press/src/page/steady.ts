/**
 * What `onCommit` reads, as a list. It is the same list for as long as all
 * that is in it is the same, so that nothing is drawn again for no reason.
 */
export function steady(
	read: () => readonly unknown[],
): () => readonly unknown[] {
	let last: readonly unknown[] = []
	return () => {
		const now = read()
		const same =
			now.length === last.length &&
			now.every((each, at) => Object.is(each, last[at]))
		if (!same) last = now
		return last
	}
}
