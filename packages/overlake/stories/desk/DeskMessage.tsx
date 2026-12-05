import type { SpaElement } from "@atom.io/spa"
import { onCommit, useId } from "@atom.io/spa"
import { computePosition, flip, offset, shift } from "@floating-ui/dom"

import css from "./DeskMessage.module.css"
import { FormButton } from "./FormButton.tsx"

/** What an answer does to the thing being asked about. */
type AnswerMeaning = `cancel` | `confirm`

export type DeskAnswer = {
	label: string
	/** Whether this answer goes ahead or backs out. It decides the key. */
	means: AnswerMeaning
	onClick?: () => void
}

/**
 * The two keys that answer every question: C cancels and V confirms. They
 * lie side by side under the left hand, below the Q and E that go back and
 * on, and they never change from one question to the next, so the hand can
 * answer before the words are read.
 */
const ANSWER_KEYS: Record<AnswerMeaning, string> = { cancel: `c`, confirm: `v` }

/** From answer to answer, on the arrows. */
const STEPS: Record<string, -1 | 1> = {
	ArrowLeft: -1,
	ArrowUp: -1,
	ArrowRight: 1,
	ArrowDown: 1,
}

/** How close the question may come to the edge of the window. */
const EDGE = 6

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
 * and so does C when no answer is a cancel: `onDismiss` hears of both.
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
	const ordered = (): DeskAnswer[] => [
		...props.answers.filter((answer) => answer.means === `cancel`),
		...props.answers.filter((answer) => answer.means === `confirm`),
	]
	onCommit(
		() => props.open,
		(open) => {
			const box = dialog
			if (!open || box === null) return
			// Before the box takes the keys: whatever has them is what is asked about.
			const anchor = props.anchor?.() ?? document.activeElement
			if (!box.open) box.showModal()
			const confirm = box.querySelector<HTMLElement>(
				`[data-variant="accent"] button`,
			)
			;(confirm ?? box.querySelector<HTMLElement>(`button`))?.focus()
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
				}}
				data-state={props.open ? `open` : `closed`}
				aria-labelledby={captionId}
				onCancel={(event) => {
					event.preventDefault()
					props.onDismiss?.()
				}}
				onAnimationEnd={(event) => {
					if (event.target !== event.currentTarget || props.open) return
					event.currentTarget.close()
				}}
				onKeyDown={(event) => {
					// The page behind is not listening.
					event.stopPropagation()
					if (event.ctrlKey || event.metaKey || event.altKey) return
					const key =
						event.key.length === 1 ? event.key.toLowerCase() : event.key
					const answer = props.answers.find(
						(each) => ANSWER_KEYS[each.means] === key,
					)
					if (answer !== undefined) {
						event.preventDefault()
						answer.onClick?.()
						return
					}
					if (key === ANSWER_KEYS.cancel) {
						event.preventDefault()
						props.onDismiss?.()
						return
					}
					const step = STEPS[key]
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
