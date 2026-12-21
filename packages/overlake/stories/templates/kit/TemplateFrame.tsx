import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import { CountBadge } from "../../../src/CountBadge.tsx"
import { IconButton } from "../../../src/IconButton.tsx"
import type { IconName } from "../../../src/icons.ts"
import { NoiseGrain } from "../../../src/NoiseGrain.tsx"
import { SkyWindow } from "../../../src/SkyWindow.tsx"
import css from "./TemplateFrame.module.css"

/** A key or two, and what they are for. */
export type FrameKey = [keys: string, use: string]

/** What a phone has in place of a key: the same thing, to touch. */
export type FrameAct = {
	icon: IconName
	label: string
	run: () => void
	pressed?: boolean
}

/** The bar's line to type in, while it is open. */
export type FrameAsk = {
	/** The word before it, set as the bar's other names are. */
	label: string
	placeholder: string
	value: string
	onInput: (value: string) => void
	/** Enter keeps what was typed; Escape takes it back. */
	onEnd: (keep: boolean) => void
}

/**
 * A few things to choose between, offered over the bar: a key and a word
 * each, near the thumb and with what they are for still in view.
 */
export type FrameChoice = {
	label: string
	options: readonly string[]
	/** The option that is chosen now, if one is. */
	current?: string | undefined
	onPick: (option: string) => void
	onLeave: () => void
}

/**
 * The frame of a template: an application on the desk, from a phone to a
 * wall. It is the desk's own furniture, for any data.
 *
 * - At the top, the application's name, and its saved views as a pivot's
 *   headers: a saved view is a pivot item that remembers its filters.
 * - Under them, if there is one, the line of filters (`FilterLine`).
 * - Then the columns (`FrameColumn`), as many whole ones as there is room
 *   for, measured from the frame's own box.
 * - On the bottom edge, one bar that is not content: what is in view, and
 *   the keys worth knowing. It opens into a line to type in (`ask`). On a
 *   phone it is an application bar, with `acts` as icons.
 * - Over the bar, when there is a choice to make (`choice`), the options,
 *   numbered: a number key or a press picks one, and Escape leaves it.
 *
 * The frame is the window's height however short it is, keeps clear of a
 * notch and a home bar, and takes the keys: `onKey` hears every key that a
 * field does not.
 */
export function TemplateFrame(props: {
	title: string
	views: string[]
	view: string
	onView: (view: string) => void
	filters?: Children
	children?: Children
	/** What is in view, said on the bar. */
	said?: Children
	count?: number
	keys: FrameKey[]
	acts: FrameAct[]
	ask?: FrameAsk | undefined
	choice?: FrameChoice | undefined
	onKey?: (event: KeyboardEvent) => void
}): SpaElement {
	let input: HTMLInputElement | null = null
	let frame: HTMLElement | null = null
	onCommit(
		() => props.ask !== undefined,
		(open) => {
			if (open) input?.focus()
			else if (frame?.contains(document.activeElement) !== true) {
				frame?.focus({ preventScroll: true })
			}
		},
	)
	// Turning to another view takes away what had the focus, as a filter
	// that view has not got; the keys stay with the frame all the same.
	onCommit(
		() => props.view,
		() => {
			const at = document.activeElement
			if (at === null || at === document.body || !at.isConnected) {
				frame?.focus({ preventScroll: true })
			}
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
				const choice = props.choice
				if (choice !== undefined) {
					// While there is a choice to make, the keys make it.
					const index = Number.parseInt(event.key, 10) - 1
					const option = choice.options[index]
					if (option !== undefined) choice.onPick(option)
					else if (event.key === `Escape`) choice.onLeave()
					if (!event.metaKey && !event.ctrlKey && event.key !== `Tab`) {
						event.preventDefault()
					}
					return
				}
				// An open menu has the keys to itself.
				if (event.target instanceof Element && event.target.closest(`dialog`)) {
					return
				}
				props.onKey?.(event)
			}}
		>
			<NoiseGrain />
			<header>
				<small>{props.title}</small>
				<nav aria-label="Views">
					{props.views.map((view) => (
						<button
							key={view}
							type="button"
							tabIndex={-1}
							aria-current={props.view === view}
							onClick={() => {
								props.onView(view)
							}}
						>
							{view}
						</button>
					))}
				</nav>
			</header>
			{props.filters === undefined ? null : (
				<frame-filters>{props.filters}</frame-filters>
			)}
			<frame-body>{props.children}</frame-body>
			<footer data-ask={props.ask === undefined ? undefined : ``}>
				<SkyWindow />
				{props.choice === undefined ? null : (
					<frame-choice role="group" aria-label={props.choice.label}>
						<SkyWindow />
						<small>{props.choice.label}</small>
						{props.choice.options.map((option, index) => (
							<button
								key={option}
								type="button"
								tabIndex={-1}
								aria-pressed={props.choice?.current === option}
								aria-keyshortcuts={index < 9 ? String(index + 1) : undefined}
								onMouseDown={(event) => {
									event.preventDefault()
								}}
								onClick={() => {
									props.choice?.onPick(option)
								}}
							>
								<kbd>{index < 9 ? index + 1 : ``}</kbd>
								{option}
							</button>
						))}
					</frame-choice>
				)}
				<frame-said>{props.said}</frame-said>
				<frame-keys>
					{props.keys.map(([keys, use]) => (
						<span key={keys}>
							<kbd>{keys}</kbd>
							{use}
						</span>
					))}
				</frame-keys>
				<frame-acts>
					{props.acts.map((act) => (
						<IconButton
							key={act.label}
							icon={act.icon}
							label={act.label}
							pressed={act.pressed}
							onClick={act.run}
						/>
					))}
				</frame-acts>
				{props.count !== undefined && props.count > 0 ? (
					<frame-count>
						<CountBadge count={props.count} label={`${props.count} selected`} />
					</frame-count>
				) : null}
				{props.ask === undefined ? null : (
					<label>
						<span>{props.ask.label}</span>
						<input
							type="text"
							spellcheck={false}
							autocomplete="off"
							aria-label={props.ask.label}
							placeholder={props.ask.placeholder}
							value={props.ask.value}
							ref={(element) => {
								input = element
							}}
							onInput={(event) => {
								props.ask?.onInput(event.currentTarget.value)
							}}
							onKeyDown={(event) => {
								if (event.key === `Enter` || event.key === `Escape`) {
									event.preventDefault()
									event.stopPropagation()
									props.ask?.onEnd(event.key === `Enter`)
								}
							}}
						/>
					</label>
				)}
			</footer>
		</template-frame>
	)
}
