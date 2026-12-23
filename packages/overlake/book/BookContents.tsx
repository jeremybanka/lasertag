import type { SpaElement } from "@atom.io/spa"

import { PageHeader } from "../src/PageHeader.tsx"
import css from "./BookContents.module.css"
import { WRITTEN } from "./chapters.ts"
import type { Rule } from "./outline.ts"
import { CHAPTERS, PRINCIPLES } from "./outline.ts"

/** What is still to be said of a rule, if anything is. */
function standing(rule: Rule): string | undefined {
	const parts = [
		...(rule.proposed ? [`New here, to be settled.`] : []),
		...(rule.gap === undefined ? [] : [`Not kept yet: ${rule.gap}`]),
	]
	return parts.length === 0 ? undefined : parts.join(` `)
}

/** The first page: what the book is for, what it holds to, and every rule. */
export function BookContents(): SpaElement {
	return (
		<book-contents class={css.class}>
			<PageHeader application="overlake" title="the book" />
			<contents-opening>
				<p>
					This is for someone about to design a screen with overlake, whether or
					not they have seen it before. It says what makes a screen belong, and
					why, so that you can work out what it does not say.
				</p>
				<p>
					Each rule has a number, a reason, and two plates: one that keeps it
					and one that breaks it. The plates are drawn with the real components,
					and can be pressed. When two people disagree, one of them can point to
					a rule. If the reason does not hold, the rule should change.
				</p>
				<p>
					It learned most from two books: the guides to Metro, from around 2010,
					and Apple’s <cite>Human Interface Guidelines</cite> of 1987. Where
					they disagree, it says which we follow.
				</p>
			</contents-opening>
			<section>
				<h2>what we hold to</h2>
				<dl>
					{PRINCIPLES.map(({ says, means, from }) => (
						<div key={says}>
							<dt>{says}</dt>
							<dd>
								{means} <small>{from}</small>
							</dd>
						</div>
					))}
				</dl>
			</section>
			{CHAPTERS.map((chapter, at) => (
				<section key={chapter.id}>
					<h2>
						{at + 1}{" "}
						{chapter.id in WRITTEN ? (
							<a href={`#${chapter.id}`}>{chapter.title}</a>
						) : (
							chapter.title
						)}
					</h2>
					<contents-rules>
						<p>{chapter.about}</p>
						<ol>
							{chapter.rules.map((rule, index) => (
								<li key={rule.id}>
									<b>
										{at + 1}.{index + 1}
									</b>
									<span>
										{chapter.id in WRITTEN ? (
											<a href={`#${chapter.id}/${rule.id}`}>{rule.says}</a>
										) : (
											rule.says
										)}
										{standing(rule) === undefined ? null : (
											<small>{standing(rule)}</small>
										)}
									</span>
								</li>
							))}
						</ol>
					</contents-rules>
				</section>
			))}
		</book-contents>
	)
}
