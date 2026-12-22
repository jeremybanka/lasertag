import type { Children, SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"

import { useCommands } from "../../../src/desk/command-keys.ts"
import { CommandBar } from "../../../src/desk/CommandBar.tsx"
import { CommandPalette } from "../../../src/desk/CommandPalette.tsx"
import { answer, runCommand } from "../../../src/foundations/index.ts"
import { NoiseGrain } from "../../../src/NoiseGrain.tsx"
import type { FindLine } from "./find-line.ts"
import type { FramePivot } from "./frame-pivot.ts"
import { framePivot } from "./frame-pivot.ts"
import type {
	FrameAsk,
	FrameChoice,
	FrameCommand,
	FrameHint,
} from "./frame-state.ts"
import css from "./TemplateFrame.module.css"

export type {
	FrameAsk,
	FrameChoice,
	FrameCommand,
	FrameHint,
} from "./frame-state.ts"
export { countOf, turning } from "./frame-state.ts"

/**
 * The frame of a template: an application on the desk, from a phone to a
 * wall. It is the desk's own furniture, for any data.
 *
 * - At the top, the application's name, and its saved views as a pivot: the
 *   one in view stands first, and the rest wait after it. `q` and `e` turn
 *   it, and so do a press, the wheel, and a finger swiping the page.
 * - Under them, if there is one, the line of filters (`FilterLine`). On a
 *   phone it is over the bar instead: nothing to press but the headers is in
 *   the top half, where a thumb does not reach, and those a swipe turns.
 * - Then the columns (`FrameColumn`), as many whole ones as there is room
 *   for, measured from the frame's own box.
 * - On the bottom edge, one bar that is not content: what is in view, the
 *   commands pinned to the figures as segments of it, and the keys worth
 *   knowing, each a button as well. It opens into a line to type in (`ask`).
 *   On a phone it is an application bar, with a few commands as icons and
 *   the palette after them.
 * - Over the bar, when there is a choice to make (`choice`), the options,
 *   numbered: a number key or a press picks one, and Escape or `c` leaves it.
 *
 * Everything the template can do is one list, `commands`, and the frame
 * draws every way to do it from that list: the keys, the hints on the bar
 * (`hints`), the icons on a phone's (`acts`), the palette (`CommandPalette`),
 * which finds any of them by name, and the hotbar. The frame adds its own
 * commands after the template's: turning the views, going to each, and the
 * palette. The keys that mean one thing everywhere are given by a command's
 * `role`. A template that gives one of them another meaning is not shown at
 * all, nor is one whose button would have more than two words: it throws,
 * and says what is wrong (`checkCommands`).
 *
 * The bar says which view is in view, then what the template says of it
 * (`said`), how many are selected (`count`), and the words it was narrowed to
 * (`find`, a `findLine`, whose line and command are the frame's to draw).
 *
 * The figures, 1 to 0, are whatever a person pins to them, and so is Shift
 * and each: while it is held those ten stand on the bar. They are kept
 * between visits; `hotbar` is what they hold until then.
 *
 * The frame is the window's height however short it is, keeps clear of a
 * notch and a home bar, and takes the keys.
 */
export function TemplateFrame<View extends string>(props: {
	title: string
	views: readonly View[]
	view: View
	onView: (view: View) => void
	filters?: Children
	children?: Children
	/** What is in view, said on the bar after the view's name. */
	said?: Children
	/** How many are selected. */
	count?: number
	/** All the template can do, its most particular first. */
	commands: readonly FrameCommand[]
	/** Which commands the bar names, with their keys, where there are keys. */
	hints: readonly FrameHint[]
	/** Which commands a phone's bar has as icons: three at most. */
	acts: readonly string[]
	/** What the figures hold until a person pins their own: commands' ids. */
	hotbar?: readonly (string | null)[] | undefined
	/** The line that finds things by their words. */
	find?: FindLine | undefined
	/** Something else to ask for on the bar. */
	ask?: FrameAsk | undefined
	choice?: FrameChoice | undefined
}): SpaElement {
	const { find } = props
	const getFind = find === undefined ? undefined : useGetter(find.state)
	let frame: HTMLElement | null = null
	let header: HTMLElement | null = null
	let strip: HTMLElement | null = null
	let tablist: HTMLElement | null = null
	let mirror: HTMLElement | null = null
	let body: HTMLElement | null = null
	let pivot: FramePivot | undefined
	/** How the view was last turned: a press on a header always goes forward. */
	let turning: { way: -1 | 1; by: `keys` | `pointer` } | undefined
	const home = (): void => {
		frame?.focus({ preventScroll: true })
	}
	const turnTo = (way: -1 | 1, by: `keys` | `pointer` = `keys`): void => {
		const count = props.views.length
		const next =
			props.views[(props.views.indexOf(props.view) + way + count) % count]
		if (next === undefined || next === props.view) return
		turning = { way, by }
		props.onView(next)
	}
	const goTo = (view: View): void => {
		if (view === props.view) return
		turning = { way: 1, by: `pointer` }
		props.onView(view)
	}

	const commands = useCommands({
		name: props.title,
		hotbar: props.hotbar,
		home,
		/** The line to find by, the template's commands, then the frame's own. */
		commands: () => [
			...(find === undefined ? [] : [find.command]),
			...props.commands,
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
			...props.views.map((view) => ({
				id: `frame:view:${view}`,
				label: view,
				title: `go to ${view}`,
				group: `view`,
				off: view === props.view && `it is in view`,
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
				count: () => props.views.length,
				turn: (way) => {
					turnTo(way, `pointer`)
				},
			},
		)
		pivot.show(props.views.indexOf(props.view))
	})
	onCleanup(() => {
		pivot?.dispose()
	})
	onCommit(
		() => props.view,
		(view, before) => {
			if (before !== undefined) {
				const { way, by } = turning ?? { way: 1, by: `pointer` }
				const from = props.views.indexOf(before)
				pivot?.turned(from, props.views.indexOf(view), way, by)
				turning = undefined
			}
			// Turning to another view takes away what had the focus, as a filter
			// that view has not got; the keys stay with the frame all the same.
			const at = document.activeElement
			if (at === null || at === document.body || !at.isConnected) home()
		},
	)

	return (
		<template-frame
			class={css.class}
			tabIndex={0}
			aria-label={props.title}
			ref={(element) => {
				frame = element
			}}
			onKeyDown={(event) => {
				if (event.defaultPrevented) return
				if (event.target instanceof HTMLInputElement) return
				if (event.target instanceof HTMLTextAreaElement) return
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
			<header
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
							{props.views.map((view) => (
								<button
									key={view}
									type="button"
									tabIndex={-1}
									aria-current={props.view === view}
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
			</header>
			{props.filters === undefined ? null : (
				<frame-filters>{props.filters}</frame-filters>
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
					name={props.view}
					said={
						<>
							{props.said}
							{(getFind?.().kept ?? ``) === `` ? null : (
								<span>“{getFind?.().kept}”</span>
							)}
						</>
					}
					count={props.count}
					hints={props.hints}
					acts={props.acts}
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
		</template-frame>
	)
}
