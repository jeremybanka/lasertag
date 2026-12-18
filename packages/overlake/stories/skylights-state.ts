import { atom } from "atom.io"

/** Which folder the mail scene is in, and which of its letters is open. */
export const mailAtom = atom<{ folder: string; open: string }>({
	key: `demoSkylightsMail`,
	default: { folder: `inbox`, open: `Wren Okafor` },
})

/** Whether the question about a sheet is being asked. */
export const sheetQuestionAtom = atom<boolean>({
	key: `demoSkylightsSheetQuestion`,
	default: true,
})

/** What was last answered to it, printed back on the page. */
export const sheetAnswerAtom = atom<string>({
	key: `demoSkylightsSheetAnswer`,
	default: `not answered yet`,
})
