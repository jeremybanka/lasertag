import type { SpaElement } from "@atom.io/spa"

import css from "./PageHeader.module.css"

/**
 * The top of a page: the application's name in small capitals, then the page
 * title, large, light and lowercase. There is no bar and no back button.
 */
export function PageHeader(props: {
	application: string
	title: string
}): SpaElement {
	return (
		<page-header class={css.class}>
			<small>{props.application}</small>
			<h1>{props.title}</h1>
		</page-header>
	)
}
