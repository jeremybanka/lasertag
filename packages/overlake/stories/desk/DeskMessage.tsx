import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, useId } from "@atom.io/spa"
import { computePosition, flip, offset, shift } from "@floating-ui/dom"

import { focusFirst, returnFocus } from "../../src/foundations/focus.ts"
import type { Answer } from "../../src/foundations/keys.ts"
import { answer, DESK_ANSWERS } from "../../src/foundations/keys.ts"
import type { LayerOptions } from "../../src/foundations/layers.ts"
import { layer } from "../../src/foundations/layers.ts"
import type { PresenceOptions } from "../../src/foundations/presence.ts"
import { presence } from "../../src/foundations/presence.ts"
import type { Binding } from "../../src/foundations/surface.ts"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import css from "./DeskMessage.module.css"
import { FormButton } from "./FormButton.tsx"

export type DeskAnswer = {
	label: string
	/** Whether this answer goes ahead or backs out. It decides the key. */
	means: Answer
	onClick?: () => void
}

/**
 * The key printed on each answer: C cancels and V confirms, in every
 * question (`DESK_ANSWERS`), so the hand can answer before the words are
 * read.
 */
const ANSWER_KEYS = Object.fromEntries(
	Object.entries(DESK_ANSWERS).map(([key, means]) => [means, key]),
) as Record<Answer, string>

/** From answer to answer, on the arrows. */
const STEPS: Record<string, -1 | 1> = {
	ArrowLeft: -1,
	ArrowUp: -1,
	ArrowRight: 1,
	ArrowDown: 1,
}

/** How close the question may come to the edge of the window: the page's gutter. */
const EDGE = 19

/**
 * A question, asked where the thing it is about already is. It hangs off
 * the row or button that had the keys when it was asked, as though that row
 * had opened downward, and it is as wide as the row. The rest of the page
 * is washed back and that row is not. Nothing is asked from the top of the
 * window or the middle of it, where nobody was looking.
 *
 * The page behind takes no keys until it is answered. The answers are set
 * in the order of their keys, cancel on the left and confirm on the right,
 * and each prints its key. Enter gives the answer the keys are on, which is
 * confirm to begin with; the arrows and Tab go between them. Escape cancels,
 * and so does C when no answer is a cancel: `onDismiss` hears of both. A
 * press outside does nothing: a question is answered. Once it is answered
 * the box plays its exit, closes, and gives the keys back to the row.
 *
 * `open` is yours to hold. `anchor` names something else to hang from, for
 * a question that is not about what has the keys.
 */
export function DeskMessage(props: {
	open: boolean
	caption: string
	message?: string
	answers: DeskAnswer[]
	anchor?: () => Element | null
	onDismiss?: () => void
}): SpaElement {
	const captionId = useId()
	let dialog: HTMLDialogElement | null = null
	let giveBack: ReturnType<typeof returnFocus> | undefined
	let layered: Binding<LayerOptions> | undefined
	let leaving: Binding<PresenceOptions> | undefined
	const layering = (): LayerOptions => ({
		open: props.open,
		surface: `desk`,
		outsidePress: false,
		onDismiss: () => {
			props.onDismiss?.()
		},
	})
	const following = (): PresenceOptions => ({
		open: props.open,
		onExited: () => {
			if (dialog?.open !== true) return
			dialog.close()
			giveBack?.(dialog)
		},
	})
	onCleanup(() => {
		layered?.dispose()
		leaving?.dispose()
	})
	const ordered = (): DeskAnswer[] => [
		...props.answers.filter((answer) => answer.means === `cancel`),
		...props.answers.filter((answer) => answer.means === `confirm`),
	]
	onCommit(
		() => props.open,
		(open) => {
			const box = dialog
			layered?.update(layering())
			leaving?.update(following())
			if (!open || box === null) return
			// Before the box takes the keys: whatever has them is what is asked about.
			const anchor = props.anchor?.() ?? document.activeElement
			giveBack = returnFocus()
			if (!box.open) box.showModal()
			focusFirst(box, { prefer: `[data-variant="accent"] button` })
			if (anchor === null || anchor === document.body) {
				box.style.removeProperty(`translate`)
				box.style.removeProperty(`min-width`)
				box.style.setProperty(`--anchor-height`, `0px`)
				return
			}
			// The box lies over its row as well as under it, and is clear there:
			// the row shows through at full strength while the page is washed.
			const row = anchor.getBoundingClientRect()
			box.style.setProperty(`--anchor-height`, `${row.height}px`)
			box.style.setProperty(
				`min-width`,
				`${Math.min(row.width, window.innerWidth - EDGE * 2)}px`,
			)
			void computePosition(anchor, box, {
				placement: `bottom-start`,
				strategy: `fixed`,
				middleware: [
					offset(-row.height),
					flip({ fallbackPlacements: [`top-start`] }),
					shift({ padding: EDGE }),
				],
			}).then(({ x, y, placement }) => {
				box.style.setProperty(`translate`, `${x}px ${y}px`)
				box.dataset[`side`] = placement.startsWith(`top`) ? `above` : `below`
			})
		},
	)
	return (
		<desk-message class={css.class}>
			<dialog
				ref={(element) => {
					dialog = element
					if (element === null || layered !== undefined) return
					layered = layer(element, layering())
					leaving = presence(element, following())
				}}
				data-state={props.open ? `open` : `closed`}
				aria-labelledby={captionId}
				onKeyDown={(event) => {
					// The page behind is not listening.
					event.stopPropagation()
					// Escape is the layer's; Enter works the answer it is on.
					const given =
						event.key === `Escape` || event.key === `Enter`
							? undefined
							: answer(event, `desk`, event.target)
					if (given !== undefined) {
						event.preventDefault()
						const chosen = props.answers.find((each) => each.means === given)
						if (chosen !== undefined) chosen.onClick?.()
						else if (given === `cancel`) props.onDismiss?.()
						return
					}
					const step = STEPS[event.key]
					if (step === undefined) return
					event.preventDefault()
					const answers = [
						...event.currentTarget.querySelectorAll<HTMLElement>(`button`),
					]
					const at = answers.indexOf(document.activeElement as HTMLElement)
					answers[at + step]?.focus()
				}}
			>
				<header>
					<SkyWindow />
					<h2 id={captionId}>{props.caption}</h2>
					{props.message ? <p>{props.message}</p> : null}
				</header>
				<footer>
					{ordered().map((answer) => (
						<FormButton
							key={answer.means}
							hint={ANSWER_KEYS[answer.means]}
							variant={answer.means === `confirm` ? `accent` : `outline`}
							onClick={() => {
								answer.onClick?.()
							}}
						>
							{answer.label}
						</FormButton>
					))}
				</footer>
			</dialog>
		</desk-message>
	)
}
