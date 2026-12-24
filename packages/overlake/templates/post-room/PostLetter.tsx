import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"
import { FormButton, SigilName, spokenAgo } from "overlake/desk"

import type { Letter } from "./data.ts"
import css from "./PostLetter.module.css"
import {
	markDone,
	postChoosingAtom,
	postDraftsAtom,
	postWritingAtom,
	send,
	toggleStar,
	write,
	writersAtom,
} from "./state.ts"

/**
 * The open letter: what about, who from, and what it says, set as a page
 * of reading type and not as a message bubble. At its foot, what can be
 * done with it, each with its key, and an answer written in place: the
 * letter stays in view above it.
 */
export function PostLetter(props: { letter: Letter }): SpaElement {
	const getWriting = useGetter(postWritingAtom)
	const setWriting = useSetter(postWritingAtom)
	const getDrafts = useGetter(postDraftsAtom)
	const getWriters = useGetter(writersAtom)
	let field: HTMLTextAreaElement | null = null
	const draft = (): string =>
		getDrafts().find((each) => each.id === props.letter.id)?.text ?? ``
	onCommit(getWriting, (writing) => {
		if (!writing) return
		field?.focus()
		// Go on from the end of what was begun.
		field?.setSelectionRange(field.value.length, field.value.length)
	})
	const role = (): string =>
		getWriters().find((each) => each.name === props.letter.from)?.role ?? ``
	return (
		<post-letter class={css.class}>
			<h2>{props.letter.subject}</h2>
			<p>
				<SigilName name={props.letter.from} />
				<span>{role()}</span>
				<time>{spokenAgo(props.letter.at)} ago</time>
			</p>
			<article>
				{props.letter.body.map((paragraph, index) => (
					<p key={index}>{paragraph}</p>
				))}
			</article>
			{!getWriting() ? null : (
				<label>
					<span>answer</span>
					<textarea
						rows={5}
						placeholder={`To ${props.letter.from.split(` `)[0]}…`}
						value={draft()}
						ref={(element) => {
							field = element
						}}
						onInput={(event) => {
							write(props.letter, event.currentTarget.value)
						}}
						onKeyDown={(event) => {
							if (event.key === `Escape`) {
								setWriting(false)
							} else if (
								event.key === `Enter` &&
								(event.metaKey || event.ctrlKey)
							) {
								event.preventDefault()
								send()
							}
						}}
					/>
				</label>
			)}
			<footer>
				{!getWriting() ? (
					<FormButton
						variant="accent"
						hint="r"
						onClick={() => setWriting(true)}
					>
						{draft() === `` ? `answer` : `keep writing`}
					</FormButton>
				) : (
					<FormButton variant="accent" hint="ctrl ↵" onClick={send}>
						send
					</FormButton>
				)}
				<FormButton hint="f" onClick={markDone}>
					{props.letter.place === `done` ? `put back` : `done`}
				</FormButton>
				<FormButton hint="b" onClick={() => setState(postChoosingAtom, true)}>
					later
				</FormButton>
				<FormButton hint="g" onClick={toggleStar}>
					{props.letter.starred ? `star off` : `star`}
				</FormButton>
			</footer>
		</post-letter>
	)
}
