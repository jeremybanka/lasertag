import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { FormButton } from "../../desk/FormButton.tsx"
import { Named } from "../kit/Named.tsx"
import type { Letter } from "./post-data.ts"
import { agoOf, WRITERS } from "./post-data.ts"
import {
	markDone,
	postChoosingAtom,
	postReplyAtom,
	send,
	toggleStar,
} from "./post-state.ts"
import css from "./PostLetter.module.css"

/**
 * The open letter: what about, who from, and what it says, set as a page
 * of reading type and not as a message bubble. At its foot, what can be
 * done with it, each with its key, and an answer written in place: the
 * letter stays in view above it.
 */
export function PostLetter(props: { letter: Letter }): SpaElement {
	const getReply = useGetter(postReplyAtom)
	const setReply = useSetter(postReplyAtom)
	let field: HTMLTextAreaElement | null = null
	onCommit(
		() => getReply() !== undefined,
		(writing) => {
			if (writing) field?.focus()
		},
	)
	const role = (): string =>
		WRITERS.find((each) => each.name === props.letter.from)?.role ?? ``
	return (
		<post-letter class={css.class}>
			<h2>{props.letter.subject}</h2>
			<p>
				<Named name={props.letter.from} />
				<span>{role()}</span>
				<time>{agoOf(props.letter.ago)} ago</time>
			</p>
			<article>
				{props.letter.body.map((paragraph, index) => (
					<p key={index}>{paragraph}</p>
				))}
			</article>
			{getReply() === undefined ? null : (
				<label>
					<span>answer</span>
					<textarea
						rows={5}
						placeholder={`To ${props.letter.from.split(` `)[0]}…`}
						value={getReply() ?? ``}
						ref={(element) => {
							field = element
						}}
						onInput={(event) => {
							setReply(event.currentTarget.value)
						}}
						onKeyDown={(event) => {
							event.stopPropagation()
							if (event.key === `Escape`) {
								setReply(undefined)
								field?.closest<HTMLElement>(`template-frame`)?.focus()
							} else if (
								event.key === `Enter` &&
								(event.metaKey || event.ctrlKey)
							) {
								event.preventDefault()
								send()
								field?.closest<HTMLElement>(`template-frame`)?.focus()
							}
						}}
					/>
				</label>
			)}
			<footer>
				{getReply() === undefined ? (
					<FormButton variant="accent" hint="r" onClick={() => setReply(``)}>
						answer
					</FormButton>
				) : (
					<FormButton variant="accent" hint="ctrl ↵" onClick={send}>
						send
					</FormButton>
				)}
				<FormButton hint="e" onClick={markDone}>
					{props.letter.place === `done` ? `back to the box` : `done`}
				</FormButton>
				<FormButton hint="h" onClick={() => setState(postChoosingAtom, true)}>
					later
				</FormButton>
				<FormButton hint="s" onClick={toggleStar}>
					{props.letter.starred ? `take the star off` : `star`}
				</FormButton>
			</footer>
		</post-letter>
	)
}
