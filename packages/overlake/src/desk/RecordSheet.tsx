import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./RecordSheet.module.css"

/**
 * A fact about a record: its name, its value, and for a value that can be
 * pressed, to change it or to narrow a list to it, what that does.
 */
export type RecordFact = readonly [
	name: string,
	value: Children,
	press?:
		| {
				run: () => void
				/** The whole of what it does. */
				title?: string
				/** The key that does the same, while there is one: `t`. */
				key?: string | undefined
		  }
		| undefined,
]

/** A part of a record, under a heading of its own: more facts, or anything. */
export type RecordPart = { heading: Children } & (
	| { body: Children; facts?: undefined }
	| { body?: undefined; facts: readonly RecordFact[] }
)

/**
 * One record, opened beside a list: its name, a line about it, the facts of
 * it as names over values that read down, then its parts, each under a
 * heading, and at the foot what can be done to it.
 *
 * On a phone what can be pressed is at the foot, near the thumb: the facts,
 * if any of them can be, and the commands.
 */
export function RecordSheet(
	props: ForwardableProps<{
		title?: Children
		lead?: Children
		facts: readonly RecordFact[]
		parts?: readonly RecordPart[]
		/** What can be done to it: a `FormButton` each. */
		acts?: Children
	}>,
): SpaElement {
	const list = (facts: readonly RecordFact[]): SpaElement => (
		<dl data-presses={facts.some(([, , press]) => press) ? `` : undefined}>
			{facts.map(([name, value, press], at) => [
				<dt key={`${at}-name`}>{name}</dt>,
				<dd key={`${at}-value`}>
					{press === undefined ? (
						value
					) : (
						<button
							type="button"
							data-content=""
							title={press.title}
							aria-keyshortcuts={press.key?.toUpperCase()}
							onClick={press.run}
						>
							{value}
						</button>
					)}
				</dd>,
			])}
		</dl>
	)
	return (
		<record-sheet class={css.class}>
			{props.title === undefined ? null : <h2>{props.title}</h2>}
			{props.lead === undefined ? null : <p>{props.lead}</p>}
			{list(props.facts)}
			{(props.parts ?? []).map((part, at) => (
				<section key={at}>
					<h3>{part.heading}</h3>
					{part.facts === undefined ? (
						<record-part>{part.body}</record-part>
					) : (
						list(part.facts)
					)}
				</section>
			))}
			{props.acts === undefined ? null : <sheet-acts>{props.acts}</sheet-acts>}
		</record-sheet>
	)
}
