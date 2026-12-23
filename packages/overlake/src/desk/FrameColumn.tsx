import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import css from "./FrameColumn.module.css"
import type { RecordList } from "./record-list.ts"

type Column = {
	/**
	 * How much room it asks for: 1, always; 2, from the room for two (41rem);
	 * 3, from the room for three (60rem).
	 */
	need?: 1 | 2 | 3
	/** Its share of the width beside the others: 1 if it is not said. */
	weight?: number
}

/** A column of whatever it is given. */
type PlainColumn = Column & {
	label: string
	heading?: Children
	children?: Children
}

/** The column of the record that is open in a list. */
type RecordColumn<Row extends { id: string }> = Column & {
	/** The list. While nothing is open in it, the column is not there. */
	of: RecordList<Row>
	/** What one is called, if it is not what the list calls it. */
	label?: string
	heading?: (record: Row) => Children
	draw: (record: Row) => Children
	/** Go on showing the record that is open if the list lets go of it. */
	keeps?: boolean
}

/**
 * One column of a `DeskFrame`, under a heading set like a pivot's.
 *
 * A frame shows as many whole columns as it has room for, never part of one.
 * In a phone's room that is one, and it is the last that asks for no more than
 * two: what is opened is in place of the list it was opened from.
 *
 * Given a list (`of`), it is the column of the record that is open there, and
 * comes and goes with it. `draw` is given the record.
 *
 * ```tsx
 * <FrameColumn label="Issues" weight={3}>
 * 	<IssueList />
 * </FrameColumn>
 * <FrameColumn of={issueList} weight={2} draw={(issue) => <IssueSheet issue={issue} />} />
 * ```
 */
export function FrameColumn<Row extends { id: string }>(
	props: ForwardableProps<PlainColumn> | ForwardableProps<RecordColumn<Row>>,
): SpaElement {
	// It reads for itself which record is open, so that going from one to the
	// next is no news to the list beside it. And the record is read once, and
	// given to what draws it: if that looked it up, it would look once more as
	// it closed, when there is none.
	const own = `of` in props ? props : undefined
	const getOpen = own && useGetter(own.of.opened)
	const getRecord = own && useGetter(own.of.openRecord)
	let kept: Row | undefined
	const record = (): Row | undefined => {
		if (getOpen?.() === undefined) return (kept = undefined)
		const now = getRecord?.() as Row | undefined
		return (kept = now ?? (own?.keeps === true ? kept : undefined))
	}
	const shut = (): boolean => own !== undefined && record() === undefined
	const heading = (): Children => {
		if (own === undefined) return (props as PlainColumn).heading
		const now = record()
		return now && own.heading?.(now)
	}
	const content = (): Children => {
		if (own === undefined) return (props as PlainColumn).children
		const now = record()
		return now && own.draw(now)
	}
	return (
		<frame-column
			class={css.class}
			role="region"
			aria-label={props.label ?? own?.of.one}
			data-need={props.need ?? (own === undefined ? 1 : 2)}
			data-shut={shut() ? `` : undefined}
			style={{ "flex-grow": props.weight ?? 1 }}
		>
			{heading() === undefined ? null : <column-head>{heading()}</column-head>}
			<column-body>{content()}</column-body>
		</frame-column>
	)
}
