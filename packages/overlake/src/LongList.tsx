import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import type { LayerOptions } from "./foundations/layers.ts"
import { layer } from "./foundations/layers.ts"
import type { Binding } from "./foundations/surface.ts"
import { GroupHeader } from "./GroupHeader.tsx"
import css from "./LongList.module.css"
import { NoiseGrain } from "./NoiseGrain.tsx"
import { SkyWindow } from "./SkyWindow.tsx"
import { jumpListOpenAtoms } from "./state/disclosure.ts"

export type LongListGroup = {
	label: string
	rows: (() => Children)[]
}

/** The letters a jump list offers when a list is filed by letter. */
const ALPHABET = `# a b c d e f g h i j k l m n o p q r s t u v w x y z`.split(
	` `,
)

/** How many letters a row of the jump list holds. */
const ACROSS = 4

/**
 * A list in groups. Each group's header stays pinned to the top of the list
 * while its rows scroll beneath it.
 *
 * A touch on a header brings out the jump list: every group at once, in
 * place of the list, to go straight to one. When the groups are filed by letter it
 * is a grid of the whole alphabet, with the letters that have no group in
 * them set down in grey; otherwise it is the groups' names, one to a line.
 * It is modal while it is out; Escape, the back button or a touch beside
 * the letters puts it away and gives the focus back to the header it came
 * from. `jump={false}` leaves the headers as headers.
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
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(jumpListOpenAtoms, key)
		})
	}
	let list: HTMLElement | null = null
	let from = 0
	let layered: Binding<LayerOptions> | undefined
	const layering = (): LayerOptions => ({
		open: getOpen(),
		surface: `phone`,
		modal: true,
		onDismiss: () => {
			setOpen(false)
		},
	})
	onCleanup(() => {
		layered?.dispose()
	})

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
		from = index
		setOpen(false)
		const section = list?.querySelectorAll(`:scope > section`)[index]
		section?.scrollIntoView({ block: `start` })
	}

	onCommit(
		() => getOpen(),
		(open, was) => {
			// First, so the header is no longer inert when it takes the focus.
			layered?.update(layering())
			if (open) {
				const label = props.groups[from]?.label.toLowerCase() ?? ``
				list
					?.querySelector<HTMLElement>(
						`jump-list [data-label="${CSS.escape(label)}"]`,
					)
					?.focus({ preventScroll: true })
			} else if (was) header(from)?.focus({ preventScroll: true })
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
								from = groupIndex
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
				<jump-list
					role="dialog"
					aria-modal="true"
					aria-label="Jump to a group"
					data-form={lettered() ? `grid` : `words`}
					ref={(element) => {
						if (element !== null && layered === undefined) {
							layered = layer(element, layering())
						}
					}}
					// A press anywhere but on a square puts the jump list away.
					onClick={(event) => {
						if (
							event.target instanceof Element &&
							event.target.closest(`button`) === null
						) {
							setOpen(false)
						}
					}}
					onKeyDown={(event) => {
						const items = [
							...event.currentTarget.querySelectorAll<HTMLButtonElement>(
								`button`,
							),
						]
						const at = items.findIndex((item) => item.matches(`:focus`))
						const across = lettered() ? ACROSS : 1
						const step: Record<string, number> = {
							ArrowRight: 1,
							ArrowLeft: -1,
							ArrowDown: across,
							ArrowUp: -across,
						}
						if (step[event.key] !== undefined) {
							const next = at + (step[event.key] ?? 0)
							items[Math.min(Math.max(next, 0), items.length - 1)]?.focus()
						} else return
						event.preventDefault()
					}}
				>
					<NoiseGrain />
					<jump-squares
						style={{ "--jump-rows": Math.ceil(offered().length / ACROSS) }}
					>
						{offered().map((label) => (
							<button
								key={label}
								type="button"
								data-label={label}
								// Not `disabled`: the arrows still walk across an empty letter.
								aria-disabled={groupOf(label) === -1}
								onClick={() => {
									if (groupOf(label) !== -1) go(groupOf(label))
								}}
							>
								{lettered() && groupOf(label) !== -1 ? (
									<SkyWindow depth="tile" />
								) : null}
								{label}
							</button>
						))}
					</jump-squares>
				</jump-list>
			) : null}
		</long-list>
	)
}
