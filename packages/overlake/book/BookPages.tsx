import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { PageGround } from "../src/PageGround.tsx"
import { BookChapter } from "./BookChapter.tsx"
import { BookContents } from "./BookContents.tsx"
import css from "./BookPages.module.css"
import { WRITTEN } from "./chapters.ts"
import { CHAPTERS } from "./outline.ts"
import { placeAtom } from "./place.ts"

/** The book, open at the contents or at a chapter that is written. */
export function BookPages(): SpaElement {
	const getPlace = useGetter(placeAtom)
	const at = (): number =>
		CHAPTERS.findIndex(({ id }) => id === getPlace().chapter)
	const chapter = () => CHAPTERS[at()]
	const text = () => WRITTEN[getPlace().chapter ?? ``]
	return (
		<book-pages class={css.class}>
			<PageGround />
			<main>
				{chapter() === undefined || text() === undefined ? (
					<BookContents />
				) : (
					<BookChapter
						key={chapter()!.id}
						chapter={chapter()!}
						number={at() + 1}
						text={text()!}
					/>
				)}
			</main>
		</book-pages>
	)
}
