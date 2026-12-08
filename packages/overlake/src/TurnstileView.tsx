import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCommit, useGetter } from "@atom.io/spa"

import { featherTurnstile } from "./feather.ts"
import { focusFirst } from "./foundations/focus.ts"
import { settled } from "./foundations/presence.ts"
import { turnstileAtoms } from "./state/turnstile.ts"
import css from "./TurnstileView.module.css"

/**
 * How a `TurnstileView` changes pages: the toolkit's page transitions. Each
 * runs one way going forward and the other way going back.
 *
 * - `turnstile`: the page hinges on its left edge like a revolving door.
 * - `slide-up`: pages slide up and fade going forward, and down going back.
 * - `slide-left`: pages slide left and fade going forward, and right going
 *   back. These are slower: 500ms in and 300ms out.
 * - `swivel`: the page tips about its horizontal middle, as dialogs and
 *   pickers arrive.
 * - `swivel-full-screen`: the gentler swivel the toolkit gives a page that
 *   covers the whole screen.
 * - `rotate`: the page turns a quarter about its middle, clockwise going
 *   forward. The phone used it for a change of orientation.
 */
export type PageTransition =
	| `turnstile`
	| `slide-up`
	| `slide-left`
	| `swivel`
	| `swivel-full-screen`
	| `rotate`

/**
 * A stack of pages that change places. By default they turn through a
 * turnstile: the page hinges on its left edge like a revolving door; set
 * `transition` for another of the toolkit's. The outgoing page finishes
 * leaving before the incoming page starts to arrive.
 *
 * Set `feather` and the page no longer swings as one sheet. Its parts swing
 * one after another instead: wrap the title and the rows of each page in a
 * `FeatherGroup` to say what the parts are. Anything outside a group simply
 * appears and disappears, so put the whole page in groups. Going forward, the
 * part that was pressed is the last to leave.
 *
 * Navigation lives in `turnstileAtoms` under this view's `name`. Any component
 * can move the view with `turnstileForward` or `turnstileBackward`. If the
 * keys were on the page that left, they go to the first control of the page
 * that arrives, once it has.
 */
export function TurnstileView(
	props: ForwardableProps<{
		name: string
		initial: string
		pages: Record<string, () => Children>
		feather?: boolean
		transition?: PageTransition
	}>,
): SpaElement {
	const getNavigation = useGetter(turnstileAtoms, props.name)
	const transition = (): PageTransition => props.transition ?? `turnstile`
	// Only a turnstile feathers.
	const feathered = (): boolean =>
		props.feather === true && transition() === `turnstile`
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
	onCommit(getNavigation, (navigation, was) => {
		const cause = pressed
		pressed = null
		if (view === null) return
		const incoming = view.querySelector<HTMLElement>(
			`:scope > section[data-state="in"]`,
		)
		const had = document.activeElement
		// The page that left is inert now, and would drop the keys on the page.
		const left =
			had === document.body ||
			(had !== null && view.contains(had) && !incoming?.contains(had))
		if (was !== undefined && incoming !== null && left) {
			void settled(view).then(() => {
				if (
					document.activeElement === document.body ||
					document.activeElement === had
				) {
					focusFirst(incoming)
				}
			})
		}
		if (!feathered()) return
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
			data-transition={transition()}
			data-feather={feathered() ? `` : undefined}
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
