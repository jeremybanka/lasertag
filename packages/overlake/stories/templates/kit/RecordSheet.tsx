import type { Children, SpaElement } from "@atom.io/spa"

import css from "./RecordSheet.module.css"

/** A part of a record, under a heading of its own. */
export type RecordPart = { heading: string; body: Children }

/**
 * One record, opened beside a list: its name, a line about it, the facts of
 * it as names over values that read down, then its parts, each under a
 * heading, and at the foot what can be done to it.
 */
export function RecordSheet(props: {
	title: Children
	lead?: Children
	facts: [name: string, value: Children][]
	parts?: RecordPart[]
	acts?: Children
}): SpaElement {
	return (
		<record-sheet class={css.class}>
			<h2>{props.title}</h2>
			{props.lead === undefined ? null : <p>{props.lead}</p>}
			<dl>
				{props.facts.map(([name, value]) => [
					<dt key={`${name}-name`}>{name}</dt>,
					<dd key={`${name}-value`}>{value}</dd>,
				])}
			</dl>
			{(props.parts ?? []).map((part) => (
				<section key={part.heading}>
					<h3>{part.heading}</h3>
					<record-part>{part.body}</record-part>
				</section>
			))}
			{props.acts === undefined ? null : <footer>{props.acts}</footer>}
		</record-sheet>
	)
}
