import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { SigilMark } from "overlake"
import { spokenAgo } from "overlake/desk"

import css from "./PostPerson.module.css"
import { lettersAtom, writersAtom } from "./state.ts"

/**
 * Who the open letter is from: their seal, large; what they do and where;
 * and the other letters they have sent, so an answer can be written with
 * the whole of it in mind. It takes a column only where there is room for
 * three.
 */
export function PostPerson(props: { name: string }): SpaElement {
	const getLetters = useGetter(lettersAtom)
	const getWriters = useGetter(writersAtom)
	const writer = () => getWriters().find((each) => each.name === props.name)
	const theirs = () =>
		getLetters()
			.filter((letter) => letter.from === props.name && letter.place !== `out`)
			.slice(0, 8)
	return (
		<post-person class={css.class}>
			<person-seal>
				<SigilMark name={props.name} look="ink" width="100%" strength={0.8} />
			</person-seal>
			<h3>{props.name}</h3>
			<p>{writer()?.role}</p>
			{writer()?.place ? <p>{writer()?.place}</p> : null}
			<h4>letters from them</h4>
			<ol>
				{theirs().map((letter) => (
					<li key={letter.id}>
						<span>{letter.subject}</span>
						<time>{spokenAgo(letter.at)}</time>
					</li>
				))}
			</ol>
		</post-person>
	)
}
