import type { SpaElement } from "@atom.io/spa"
import { onCommit, onMount, useGetter } from "@atom.io/spa"

import { PageHeader } from "../src/PageHeader.tsx"
import css from "./BookChapter.module.css"
import { BookRule } from "./BookRule.tsx"
import type { AnyChapterText } from "./chapters.ts"
import type { Chapter } from "./outline.ts"
import { CHAPTERS } from "./outline.ts"
import { placeAtom } from "./place.ts"

/** A chapter that is written: how it opens, and its rules one under another. */
export function BookChapter(props: {
	chapter: Chapter
	number: number
	text: AnyChapterText
}): SpaElement {
	const getPlace = useGetter(placeAtom)
	const goToRule = (): void => {
		const { chapter, rule } = getPlace()
		if (rule === undefined) scrollTo(0, 0)
		else document.getElementById(`${chapter}/${rule}`)?.scrollIntoView()
	}
	onMount(goToRule)
	onCommit(getPlace, (_, before) => {
		if (before !== undefined) goToRule()
	})
	return (
		<book-chapter class={css.class}>
			<nav>
				<a href="#">contents</a>
			</nav>
			<PageHeader
				application={`Chapter ${props.number}`}
				title={props.chapter.title}
			/>
			<chapter-opening>
				{props.text.opening.map((paragraph, index) => (
					<p key={index}>{paragraph}</p>
				))}
			</chapter-opening>
			{props.text.before === undefined ? null : (
				<chapter-notes>{props.text.before()}</chapter-notes>
			)}
			{props.chapter.rules.map((rule, index) => {
				const text = props.text.rules[rule.id]
				return text === undefined ? null : (
					<BookRule
						key={rule.id}
						chapter={props.chapter.id}
						number={`${props.number}.${index + 1}`}
						rule={rule}
						text={text}
					/>
				)
			})}
			{props.text.after === undefined ? null : (
				<chapter-notes>{props.text.after()}</chapter-notes>
			)}
			<footer>
				{[props.number - 1, props.number + 1].map((number) => {
					const other = CHAPTERS[number - 1]
					return other === undefined ? null : (
						<a key={other.id} href={`#${other.id}`}>
							<small>
								{number < props.number ? `before` : `next`}, chapter {number}
							</small>
							<strong>{other.title}</strong>
						</a>
					)
				})}
			</footer>
		</book-chapter>
	)
}
