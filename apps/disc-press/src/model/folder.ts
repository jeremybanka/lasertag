/** A folder that is to be a disc of files, and not one of video. */

/** A file in it. Its path is from inside the folder: `Data/readme.txt`. */
export type Listed = {
	path: string
	bytes: number
	/** When it was last changed, in milliseconds. */
	changed: number
}

/** The longest name that such a disc has room for. */
const LONGEST = 103
/** The longest path that Windows XP opens, less its drive's `D:\`. */
const DEEPEST = 256
/** The largest file that it reads from such a disc. */
const HEAVIEST = 2 ** 32 - 1

/**
 * Why a folder cannot be a disc that Windows XP reads, if it cannot. What makes
 * the image would give a file a shorter name, or a plainer one, and not say so:
 * whatever looks for the file by its own name would not find it.
 */
export function folderFault(files: readonly Listed[]): string | undefined {
	if (files.length === 0) return `the folder has nothing in it`
	const seen = new Set<string>()
	for (const { bytes, path } of files) {
		const names = path.split(`/`)
		for (const name of names) {
			if (name === ``) return `${path} is not a path in the folder`
			if (name.length > LONGEST)
				return `a name on a disc has ${LONGEST} letters at most: ${name}`
			// eslint-disable-next-line no-control-regex
			if (/[<>:"\\|?*;\u0000-\u001f]|[. ]$/.test(name))
				return `a disc for Windows cannot have this name on it: ${path}`
		}
		if (path.length > DEEPEST) return `it is too many folders deep: ${path}`
		if (bytes > HEAVIEST) return `a file can be 4 GB at most: ${path}`
		const plain = path.toLowerCase()
		if (seen.has(plain))
			return `Windows cannot tell this from another by its capitals: ${path}`
		seen.add(plain)
	}
	return undefined
}
