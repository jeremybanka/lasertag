import type { SpaElement } from "@atom.io/spa"

import css from "./PageHeader.module.css"

/** How many letters of the title a phone's width holds at each size. */
function lengthOf(title: string): `long` | `longer` | `longest` | undefined {
	if (title.length > 20) return `longest`
	if (title.length > 16) return `longer`
	if (title.length > 13) return `long`
	return undefined
}

/**
 * The top of a page: the application's name in small capitals, then the page
 * title, large, light and lowercase. There is no bar and no back button.
 *
 * Both start on the left edge of whatever holds the header, so give the page
 * one margin and the header shares it. On a phone a long title is set
 * smaller, so that it is never cut off.
 */
export function PageHeader(props: {
	application: string
	title: string
}): SpaElement {
	return (
		<page-header class={css.class}>
			<small>{props.application}</small>
			<h1 data-length={lengthOf(props.title)}>{props.title}</h1>
		</page-header>
	)
}
