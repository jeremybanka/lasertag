import type { SpaElement } from "@atom.io/spa"

import { PageHeader } from "../src/PageHeader.tsx"
import { OverlakeLogo } from "../stories/OverlakeLogo.tsx"
import css from "./BookContents.module.css"
import type { Rule } from "./outline.ts"
import { CHAPTERS, PRINCIPLES } from "./outline.ts"

/** The first page: what the book is for, what it holds to, and every rule. */
export function BookContents(): SpaElement {
	return (
		<book-contents class={css.class}>
			<OverlakeLogo width="110px" />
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
					The first chapters are about ways of doing things. After them come the
					things themselves, one to a page: what it is, what it is made of,
					where it goes and where it never does.
				</p>
				<p>
					It learned most from two books: the guides to Metro, from around 2010,
					and Apple’s <cite>Human Interface Guidelines</cite> of 1987.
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
						{at + 1} <a href={`#${chapter.id}`}>{chapter.title}</a>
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
										<a href={`#${chapter.id}/${rule.id}`}>{rule.says}</a>
										{rule.gap === undefined ? null : <small>{rule.gap}</small>}
										{rule.open === undefined ? null : (
											<small>Undecided. {rule.open}</small>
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
