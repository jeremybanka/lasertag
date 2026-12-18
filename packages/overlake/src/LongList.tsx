import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { GroupHeader } from "./GroupHeader.tsx"
import { JumpLetters } from "./JumpLetters.tsx"
import css from "./LongList.module.css"
import { PickerOptions } from "./PickerOptions.tsx"
import { PickerPage } from "./PickerPage.tsx"
import { jumpListFromAtoms, jumpListOpenAtoms } from "./state/disclosure.ts"

export type LongListGroup = {
	label: string
	rows: (() => Children)[]
}

/** The letters a jump list offers when a list is filed by letter. */
const ALPHABET = `# a b c d e f g h i j k l m n o p q r s t u v w x y z`.split(
	` `,
)

/**
 * A list in groups. Each group's header stays pinned to the top of the list
 * while its rows scroll beneath it.
 *
 * A touch on a header brings out the jump list, a `PickerPage` with every
 * group at once, to go straight to one. When the groups are filed by letter
 * it is a grid of the whole alphabet: the letters with a group are buttons,
 * the one it came from is filled, and the rest are set down in grey.
 * Otherwise it is the groups' names, one to a line. Escape, the back button,
 * the cross or a touch beside the sheet puts it away and gives the focus back
 * to the header it came from. `jump={false}` leaves the headers as headers.
 */
export function LongList(
	props: ForwardableProps<{
		groups: LongListGroup[]
		name?: string
		jump?: boolean
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getOpen = useGetter(jumpListOpenAtoms, key)
	const setOpen = useSetter(jumpListOpenAtoms, key)
	const getFrom = useGetter(jumpListFromAtoms, key)
	const setFrom = useSetter(jumpListFromAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(jumpListOpenAtoms, key)
			dispose(jumpListFromAtoms, key)
		})
	}
	let list: HTMLElement | null = null

	const jumps = (): boolean => props.jump ?? props.groups.length > 1
	const lettered = (): boolean =>
		props.groups.every((group) => group.label.length === 1)
	const offered = (): string[] => {
		if (!lettered()) return props.groups.map((group) => group.label)
		const labels = props.groups.map((group) => group.label.toLowerCase())
		return [...ALPHABET, ...labels.filter((label) => !ALPHABET.includes(label))]
	}
	const groupOf = (label: string): number =>
		props.groups.findIndex(
			(group) => group.label.toLowerCase() === label.toLowerCase(),
		)
	const header = (index: number): HTMLElement | null | undefined =>
		list?.querySelectorAll<HTMLElement>(`:scope > section > button`)[index]

	const go = (index: number): void => {
		setFrom(index)
		setOpen(false)
		const section = list?.querySelectorAll(`:scope > section`)[index]
		section?.scrollIntoView({ block: `start` })
	}

	onCommit(
		() => getOpen(),
		(open, was) => {
			if (!open && was) header(getFrom())?.focus({ preventScroll: true })
		},
	)

	return (
		<long-list
			class={css.class}
			data-jump-open={getOpen() ? `` : undefined}
			ref={(element) => {
				list = element
			}}
		>
			{props.groups.map((group, groupIndex) => (
				<section key={groupIndex}>
					{jumps() ? (
						<button
							type="button"
							aria-haspopup="dialog"
							aria-label={`${group.label}, jump to another group`}
							onClick={() => {
								setFrom(groupIndex)
								setOpen(true)
							}}
						>
							<GroupHeader label={group.label} />
						</button>
					) : (
						<list-heading>
							<GroupHeader label={group.label} />
						</list-heading>
					)}
					<ul>
						{group.rows.map((Row, rowIndex) => (
							<li key={rowIndex}>
								<Row />
							</li>
						))}
					</ul>
				</section>
			))}
			{jumps() ? (
				<PickerPage
					open={getOpen()}
					heading="jump to"
					label="Jump to a group"
					form="list"
					onLeave={() => {
						setOpen(false)
					}}
				>
					{lettered() ? (
						<JumpLetters
							letters={offered()}
							open={getOpen()}
							chosen={props.groups[getFrom()]?.label.toLowerCase()}
							has={(letter) => groupOf(letter) !== -1}
							onTake={(letter) => {
								go(groupOf(letter))
							}}
						/>
					) : (
						<PickerOptions
							items={offered()}
							label="Groups"
							open={getOpen()}
							chosen={getFrom()}
							onTake={go}
						/>
					)}
				</PickerPage>
			) : null}
		</long-list>
	)
}
