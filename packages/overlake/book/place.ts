import { atom } from "atom.io"

/** Where in the book the address points: a chapter, and a rule of it. */
type Place = { chapter: string | undefined; rule: string | undefined }

function placeOf(hash: string): Place {
	const [chapter, rule] = hash.replace(/^#/, ``).split(`/`)
	return { chapter: chapter === `` ? undefined : chapter, rule }
}

/** It follows the address, so a link to a rule is a link like any other. */
export const placeAtom = atom<Place>({
	key: `place`,
	default: () => placeOf(location.hash),
	effects: [
		({ setSelf }) => {
			const follow = (): void => {
				setSelf(placeOf(location.hash))
			}
			addEventListener(`hashchange`, follow)
			return () => {
				removeEventListener(`hashchange`, follow)
			}
		},
	],
})
