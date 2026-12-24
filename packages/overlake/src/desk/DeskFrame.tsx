import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"

import { answer, runCommand } from "../foundations/index.ts"
import { NoiseGrain } from "../NoiseGrain.tsx"
import { LoadingBand } from "../LoadingBand.tsx"
import type { BarAsk, BarChoice, BarCommand, BarHint } from "./command-keys.ts"
import { useCommands } from "./command-keys.ts"
import { CommandBar } from "./CommandBar.tsx"
import { CommandPalette } from "./CommandPalette.tsx"
import css from "./DeskFrame.module.css"
import { FilterLine } from "./FilterLine.tsx"
import type { DeedLog } from "./deed-log.ts"
import type { FindLine } from "./find-line.ts"
import type { FramePivot } from "./frame-pivot.ts"
import { framePivot } from "./frame-pivot.ts"
import type { SavedViews } from "./saved-views.ts"

/**
 * One application on the desk, from a phone to a wall: its name and its views
 * at the top, its columns, and one bar at the bottom for all it can do. It
 * draws nothing of what the application is about. That is its children's,
 * each in a `FrameColumn`.
 *
 * ```tsx
 * <DeskFrame title="dispatch" views={issueViews} commands={commands()}>
 * 	<FrameColumn label="Issues">
 * 		<IssueList />
 * 	</FrameColumn>
 * </DeskFrame>
 * ```
 *
 * `DeskWorld` is the other way to set out a desk: several places at once, of
 * lists it draws itself. This is for one kind of work, drawn your own way.
 *
 * - At the top, the application's name, and its `views` as a pivot: the one in
 *   view stands first, and the rest wait after it. `q` and `e` turn it, and so
 *   do a press, the wheel, and a finger swiping the page.
 * - Under them the filters of the view, if it has any. On a phone they are
 *   over the bar instead: nothing to press but the headers is in the top
 *   half, where a thumb does not reach, and those a swipe turns.
 * - Then the columns, as many whole ones as there is room for, measured from
 *   the frame's own box.
 * - On the bottom edge, one bar that is not content: what is in view, the
 *   commands pinned to the figures as segments of it, and the keys worth
 *   knowing, each a button as well. It opens into a line to type in (`ask`).
 *   On a phone it is an application bar, with a few commands as icons and
 *   the palette after them.
 * - Over the bar, when there is a choice to make (`choice`), the options,
 *   numbered: a number key or a press picks one, and Escape or `c` leaves it.
 *
 * Everything the application can do is one list, `commands`, and the frame
 * draws every way to do it from that list: the keys, the hints on the bar
 * (`hints`), the icons on a phone's (`acts`), the palette, which finds any of
 * them by name, and the hotbar. The frame adds its own commands after them:
 * turning the views, going to each, and the palette. The keys that mean one
 * thing everywhere are given by a command's `role`. An application that gives
 * one of them another meaning is not shown at all, nor is one whose button
 * would have more than two words: it throws, and says what is wrong
 * (`checkCommands`).
 *
 * The figures, 1 to 0, are whatever a person pins to them, and so is Shift
 * and each: while it is held those ten stand on the bar. They are kept
 * between visits; `hotbar` is what they hold until then.
 *
 * It is the window's height however short that is, keeps clear of a notch and
 * a home bar, and takes the keys. Pressing a button that Tab does not stop at
 * leaves them with it, and so does a field that goes away.
 *
 * What is in it is set in from its sides by `--frame-inset`, so that type
 * lines up under the headers.
 */
export function DeskFrame<View extends string>(
	props: ForwardableProps<{
		/** The application's name. What a person pins is kept under it. */
		title: string
		/** Its views and their filters: `savedViews`. */
		views: SavedViews<View, any>
		/** Its columns: `FrameColumn`. */
		children?: Children
		/** What is in view, said on the bar after the view's name. */
		said?: Children
		/**
		 * What it is waiting for, if it is: `loading the report`. A `LoadingBand`
		 * is along the top of the page, and the words are read aloud. Give it
		 * `false` when it is waiting for nothing, and the band stays, at rest.
		 * Without it there is no band, which is usual: a page whose values are
		 * faint until they come already says that it is loading.
		 */
		busy?: string | false | undefined
		/** How many are picked. */
		picked?: number
		/** All it can do, the most particular first. */
		commands?: readonly BarCommand[]
		/** Which commands the bar names, with their keys, where there are keys. */
		hints?: readonly BarHint[]
		/** Which commands a phone's bar has as icons: three at most. */
		acts?: readonly string[]
		/** What the figures hold until a person pins their own: commands' ids. */
		hotbar?: readonly (string | null)[]
		/** The line that finds things by their words: `findLine`. */
		find?: FindLine
		/**
		 * What a person has done here, to be undone: `deedLog`. The bar names
		 * undo while there is something to undo, and says what was done.
		 */
		deeds?: DeedLog
		/** Something else to ask for on the bar. */
		ask?: BarAsk
		/** A few things to choose between, over the bar. */
		choice?: BarChoice
	}>,
): SpaElement {
	const { deeds, find, views } = props
	const { names } = views
	const getView = useGetter(views.view) as () => View
	const getFacets = useGetter(views.facets)
	const getFind = find === undefined ? undefined : useGetter(find.state)
	const getDeeds = deeds === undefined ? undefined : useGetter(deeds.state)
	let frame: HTMLElement | null = null
	let header: HTMLElement | null = null
	let strip: HTMLElement | null = null
	let tablist: HTMLElement | null = null
	let mirror: HTMLElement | null = null
	let body: HTMLElement | null = null
	let pivot: FramePivot
	/** How the view was last turned: a press on a header always goes forward. */
	let turning: { way: -1 | 1; by: `keys` | `pointer` } | undefined
	const home = (): void => {
		frame?.focus({ preventScroll: true })
	}
	const turnTo = (way: -1 | 1, by: `keys` | `pointer` = `keys`): void => {
		const view = getView()
		const next =
			names[(names.indexOf(view) + way + names.length) % names.length]
		if (next === undefined || next === view) return
		turning = { way, by }
		views.show(next)
	}
	const goTo = (view: View): void => {
		if (view === getView()) return
		turning = { way: 1, by: `pointer` }
		views.show(view)
	}

	const commands = useCommands({
		name: props.title,
		hotbar: props.hotbar,
		home,
		/** The line to find by, the application's commands, then the frame's own. */
		commands: () => [
			...(find === undefined ? [] : [find.command]),
			...(props.commands ?? []),
			...(deeds === undefined || getDeeds === undefined
				? []
				: deeds.commands(getDeeds())),
			{
				id: `frame:view-before`,
				label: `view before`,
				title: `turn to the view before`,
				group: `view`,
				role: `before`,
				run: () => {
					turnTo(-1)
				},
			},
			{
				id: `frame:view-next`,
				label: `next view`,
				title: `turn to the next view`,
				group: `view`,
				role: `after`,
				run: () => {
					turnTo(1)
				},
			},
			...names.map((view) => ({
				id: `frame:view:${view}`,
				label: view,
				title: `go to ${view}`,
				group: `view`,
				off: view === getView() && `it is in view`,
				run: () => {
					goTo(view)
				},
			})),
		],
	})

	onMount(() => {
		if (
			header === null ||
			strip === null ||
			tablist === null ||
			mirror === null ||
			body === null
		)
			return
		pivot = framePivot(
			{ header, strip, tablist, mirror, body },
			{
				count: () => names.length,
				turn: (way) => {
					turnTo(way, `pointer`)
				},
			},
		)
		pivot.show(names.indexOf(getView()))
	})
	onCleanup(() => {
		pivot?.dispose()
	})
	onCommit(getView, (view, before) => {
		if (before !== undefined) {
			const { way, by } = turning ?? { way: 1, by: `pointer` }
			const from = names.indexOf(before)
			pivot?.turned(from, names.indexOf(view), way, by)
			turning = undefined
		}
		// Turning to another view takes away what had the focus, as a filter
		// that view has not got; the keys stay with the frame all the same.
		const at = document.activeElement
		if (at === null || at === document.body || !at.isConnected) home()
	})

	return (
		<desk-frame
			class={css.class}
			tabIndex={0}
			aria-label={props.title}
			ref={(element) => {
				frame = element
			}}
			onMouseDown={(event) => {
				if (!(event.target instanceof Element)) return
				if (event.target.closest(`button[tabindex="-1"]`) === null) return
				event.preventDefault()
				home()
			}}
			onKeyDown={(event) => {
				const { target } = event
				if (
					target instanceof HTMLInputElement ||
					target instanceof HTMLTextAreaElement
				) {
					// A key in a field can be the end of it.
					queueMicrotask(() => {
						if (!target.isConnected) home()
					})
					return
				}
				if (event.defaultPrevented) return
				const choice = props.choice
				if (choice !== undefined) {
					// While there is a choice to make, the keys make it.
					const index = Number.parseInt(event.key, 10) - 1
					const option = choice.options[index]
					if (option !== undefined) choice.onPick(option)
					else if (answer(event, `desk`, undefined) === `cancel`)
						choice.onLeave()
					if (!event.metaKey && !event.ctrlKey && event.key !== `Tab`) {
						event.preventDefault()
					}
					return
				}
				// An open menu has the keys to itself.
				if (event.target instanceof Element && event.target.closest(`dialog`)) {
					return
				}
				const command = commands.press(event)
				if (command === undefined) return
				event.preventDefault()
				runCommand(command)
			}}
		>
			<NoiseGrain />
			{props.busy === undefined ? null : (
				<frame-busy>
					<LoadingBand
						label={props.busy || `loading`}
						loading={props.busy !== false}
					/>
				</frame-busy>
			)}
			<frame-head
				ref={(element) => {
					header = element
				}}
			>
				<small>{props.title}</small>
				<frame-views>
					<views-strip
						ref={(element) => {
							strip = element
						}}
					>
						<span
							aria-hidden="true"
							ref={(element) => {
								mirror = element
							}}
						/>
						<nav
							aria-label="Views"
							ref={(element) => {
								tablist = element
							}}
						>
							{names.map((view) => (
								<button
									key={view}
									type="button"
									tabIndex={-1}
									aria-current={getView() === view}
									onClick={() => {
										goTo(view)
									}}
								>
									{view}
								</button>
							))}
						</nav>
					</views-strip>
				</frame-views>
			</frame-head>
			{getFacets().length === 0 ? null : (
				<frame-filters>
					<FilterLine
						facets={getFacets()}
						onChoose={views.set}
						onClear={views.clear}
					/>
				</frame-filters>
			)}
			<frame-body
				ref={(element) => {
					body = element
				}}
			>
				{props.children}
			</frame-body>
			<frame-bar>
				<CommandBar
					of={commands}
					name={getView()}
					said={
						<>
							{props.said}
							{(getFind?.().kept ?? ``) === `` ? null : (
								<span>“{getFind?.().kept}”</span>
							)}
							{getDeeds === undefined ? null : (
								<b role="status">{getDeeds().note}</b>
							)}
						</>
					}
					count={props.picked}
					hints={[
						// It comes and goes, as there is something to undo. First, it
						// moves none of the others, and is the last to go for want of room.
						...(deeds === undefined ? [] : [`undo`]),
						...(props.hints ?? []),
					]}
					acts={props.acts ?? []}
					ask={
						props.ask ??
						(getFind === undefined ? undefined : find?.ask(getFind()))
					}
					choice={props.choice}
				/>
			</frame-bar>
			{commands.getPalette().stage === `away` ? null : (
				<CommandPalette of={commands} />
			)}
		</desk-frame>
	)
}
