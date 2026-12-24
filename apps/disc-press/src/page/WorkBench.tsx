import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { partAtoms } from "./bench-state.ts"
import css from "./WorkBench.module.css"

export type BenchPart = {
	id: string
	name: string
	/** Where it stands, given the room: beside the work, or under it. */
	at: `left` | `right` | `under`
	/** Whether it has more to show than the part above it, and so more room. */
	tall?: boolean
	view: Children
}

/**
 * Something to work on, and the parts that go with it. The work has the room
 * first. With plenty, the parts stand on either side and under it, all in view.
 * With less they are a pivot beside it, and on a phone the pivot is under it,
 * where a thumb is.
 *
 * The layout is only CSS, so nothing that is in hand is let go of when a window
 * is pulled wider.
 */
export function WorkBench(
	props: ForwardableProps<{
		id: string
		/** The shape of the work: its width over its height. */
		shape: number
		stage: Children
		parts: readonly BenchPart[]
	}>,
): SpaElement {
	const getPart = useGetter(partAtoms, props.id)
	const setPart = useSetter(partAtoms, props.id)
	const front = (): string => getPart() ?? props.parts[0]?.id ?? ``
	/** What is in front of the parts beside the work, when one is under it. */
	const beside = (): string | undefined => {
		const parts = props.parts.filter(({ at }) => at !== `under`)
		return (parts.find(({ id }) => id === front()) ?? parts[0])?.id
	}
	const drawn = (at: BenchPart[`at`]): Children =>
		props.parts
			.filter((part) => part.at === at)
			.map((part) => (
				<bench-part
					key={part.id}
					role="region"
					aria-label={part.name}
					data-part={part.id}
					data-at={at}
					data-tall={part.tall === true ? `` : undefined}
					data-front={part.id === front() ? `` : undefined}
					data-beside={part.id === beside() ? `` : undefined}
				>
					<h3>{part.name}</h3>
					<part-body>{part.view}</part-body>
				</bench-part>
			))
	return (
		<work-bench class={css.class} style={{ "--shape": props.shape }}>
			<bench-floor>
				<bench-stage>
					<stage-air>{props.stage}</stage-air>
				</bench-stage>
				<nav>
					{props.parts.map(({ at, id, name }) => (
						<button
							key={id}
							type="button"
							tabIndex={-1}
							aria-current={id === front() ? `true` : undefined}
							data-at={at}
							data-beside={id === beside() ? `` : undefined}
							onClick={() => {
								setPart(id)
							}}
						>
							{name}
						</button>
					))}
				</nav>
				<bench-side data-at="left">{drawn(`left`)}</bench-side>
				<bench-side data-at="under">{drawn(`under`)}</bench-side>
				<bench-side data-at="right">{drawn(`right`)}</bench-side>
			</bench-floor>
		</work-bench>
	)
}
