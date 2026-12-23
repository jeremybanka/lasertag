import type { SpaElement } from "@atom.io/spa"

import { BookPlate } from "./BookPlate.tsx"
import css from "./BookRule.module.css"
import type { RuleText } from "./chapters.ts"
import type { Rule } from "./outline.ts"

/** A rule: its number, its sentence, its reason, and it kept and broken. */
export function BookRule(props: {
	chapter: string
	number: string
	rule: Rule
	text: RuleText
}): SpaElement {
	const notes = (): [name: string, text: string][] =>
		(
			[
				[`except`, props.text.except],
				[`kept by`, props.text.kept],
				[`not yet`, props.rule.gap],
				[`to settle`, props.rule.proposed && `This rule is new in this book.`],
			] as [string, string | undefined][]
		).filter((note): note is [string, string] => note[1] !== undefined)
	return (
		<book-rule class={css.class} id={`${props.chapter}/${props.rule.id}`}>
			<a href={`#${props.chapter}/${props.rule.id}`}>{props.number}</a>
			<section>
				<h2>{props.rule.says}</h2>
				{props.text.why.map((paragraph, index) => (
					<p key={index}>{paragraph}</p>
				))}
				<rule-plates>
					<BookPlate plate={props.text.well} right />
					<BookPlate plate={props.text.badly} right={false} />
				</rule-plates>
				{notes().length === 0 ? null : (
					<dl>
						{notes().map(([name, text]) => (
							<div key={name}>
								<dt>{name}</dt>
								<dd>{text}</dd>
							</div>
						))}
					</dl>
				)}
			</section>
		</book-rule>
	)
}
