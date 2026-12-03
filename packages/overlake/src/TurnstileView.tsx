import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit, useGetter } from "@atom.io/spa"

import { featherTurnstile } from "./feather.ts"
import { turnstileAtoms } from "./state/turnstile.ts"
import css from "./TurnstileView.module.css"

/**
 * A stack of pages that change places through a turnstile: the page hinges on
 * its left edge like a revolving door. The outgoing page finishes leaving
 * before the incoming page starts to arrive.
 *
 * Set `feather` and the page no longer swings as one sheet. Its parts swing
 * one after another instead: wrap the title and the rows of each page in a
 * `FeatherGroup` to say what the parts are. Anything outside a group simply
 * appears and disappears, so put the whole page in groups. Going forward, the
 * part that was pressed is the last to leave.
 *
 * Navigation lives in `turnstileAtoms` under this view's `name`. Any component
 * can move the view with `turnstileForward` or `turnstileBackward`.
 */
export function TurnstileView(props: {
	name: string
	initial: string
	pages: Record<string, () => Children>
	feather?: boolean
}): SpaElement {
	const getNavigation = useGetter(turnstileAtoms, props.name)
	const stateOf = (key: string): `idle` | `in` | `out` => {
		const navigation = getNavigation()
		const page = navigation.page || props.initial
		if (key === page) return `in`
		if (navigation.page === ``) return `idle`
		return key === (navigation.from || props.initial) ? `out` : `idle`
	}
	let view: HTMLElement | null = null
	// The last thing pressed inside the view: going forward, it leaves last.
	let pressed: Element | null = null
	onCommit(getNavigation, (navigation) => {
		const cause = pressed
		pressed = null
		if (!props.feather || view === null) return
		return featherTurnstile(
			view,
			view.querySelector<HTMLElement>(`:scope > section[data-state="out"]`),
			view.querySelector<HTMLElement>(`:scope > section[data-state="in"]`),
			navigation.direction,
			cause,
		)
	})
	return (
		<turnstile-view
			class={css.class}
			data-direction={getNavigation().direction}
			data-settled={getNavigation().page === `` ? `` : undefined}
			data-feather={props.feather ? `` : undefined}
			ref={(element) => {
				view = element
			}}
			// Capturing, so the press is known before its handler navigates.
			onClickCapture={(event) => {
				pressed = event.target instanceof Element ? event.target : null
			}}
		>
			{Object.entries(props.pages).map(([key, Page]) => (
				<section
					key={key}
					data-page={key}
					data-state={stateOf(key)}
					inert={stateOf(key) !== `in`}
				>
					<Page />
				</section>
			))}
		</turnstile-view>
	)
}
