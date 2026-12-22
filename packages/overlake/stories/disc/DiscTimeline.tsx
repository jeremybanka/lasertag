import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import type { DragOptions } from "../../src/foundations/press.ts"
import { drag } from "../../src/foundations/press.ts"
import type { Binding } from "../../src/foundations/surface.ts"
import type { Cue, Disc } from "./disc-data.ts"
import { chapterAt, chapterEnd, clock, cueAt, STILLS } from "./disc-data.ts"
import { pull, within } from "./disc-grips.ts"
import {
	discSelector,
	editChapter,
	editCue,
	follow,
	guideAtoms,
	letGo,
	showingAtom,
	takeCue,
} from "./disc-state.ts"
import css from "./DiscTimeline.module.css"

/** How near, in the screen's pixels, before a time is pulled to another. */
const REACH = 6
/** The least a subtitle and a chapter last, in seconds. */
const SHORTEST = { cue: 0.3, chapter: 1 }

const tenth = (time: number): number => Math.round(time * 10) / 10

const share = (disc: Disc, time: number): string =>
	`${((time - disc.from) / (disc.to - disc.from)) * 100}%`

/** Where a press on the timeline goes as the pointer does, by seconds. */
type Held = (by: number, free: boolean) => number | undefined

/**
 * The feature from end to end: its chapters, and its subtitles under them.
 * The head goes wherever the hand does, and the picture with it. Drag a
 * subtitle to move it or an end of it to trim it, and drag the line between
 * two chapters to move the cut. Times are pulled to each other in passing,
 * and Alt lets them by.
 */
export function DiscTimeline(): SpaElement {
	const id = useId()
	const getDisc = useGetter(discSelector)
	const getShowing = useGetter(showingAtom)
	const getGuides = useGetter(guideAtoms, id)
	const setGuides = useSetter(guideAtoms, id)
	const dispose = useDisposal()
	let line: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined
	let held: Held | undefined

	const time = (): number | undefined => {
		const showing = getShowing()
		return `time` in showing ? showing.time : undefined
	}
	const said = (): string => {
		const now = time() ?? getDisc().from
		return `${getDisc().chapters[chapterAt(getDisc(), now)]?.name}, ${clock(now)}`
	}
	const current = (): string | undefined => {
		const now = time()
		return now === undefined ? undefined : cueAt(getDisc(), now)?.id
	}
	/** Seconds to each of the screen's pixels. */
	const scale = (): number => {
		const { from, to } = getDisc()
		return (to - from) / (line?.getBoundingClientRect().width || 1)
	}
	const timeAt = (clientX: number): number => {
		const { from, to } = getDisc()
		const left = line?.getBoundingClientRect().left ?? 0
		return within(tenth(from + (clientX - left) * scale()), from, to - 0.1)
	}

	/** Where a subtitle can be: between the one before it and the one after. */
	const room = (cue: Cue): [from: number, to: number] => {
		const { cues, from, to } = getDisc()
		const at = cues.findIndex((each) => each.id === cue.id)
		return [cues[at - 1]?.to ?? from, cues[at + 1]?.from ?? to]
	}
	const levels = (cue: Cue | undefined): number[] => {
		const { cues, chapters } = getDisc()
		return [
			...chapters.map(({ at }) => at),
			...cues
				.filter((each) => each.id !== cue?.id)
				.flatMap(({ from, to }) => [from, to]),
		]
	}
	const pulled = (times: number[], to: number[], free: boolean): number => {
		const found = free ? undefined : pull(times, to, REACH * scale())
		setGuides(found ? [{ axis: `x`, at: found.at }] : [])
		return found?.by ?? 0
	}

	const holdCue = (cue: Cue, end: string | null | undefined): Held => {
		const [least, most] = room(cue)
		const to = levels(cue)
		if (end === `from`) {
			return (by, free) => {
				const wanted = cue.from + by
				const from = within(
					tenth(wanted + pulled([wanted], to, free)),
					least,
					tenth(cue.to - SHORTEST.cue),
				)
				editCue(cue.id, `trimmed a subtitle`, { from })
				return from
			}
		}
		if (end === `to`) {
			return (by, free) => {
				const wanted = cue.to + by
				const end = within(
					tenth(wanted + pulled([wanted], to, free)),
					tenth(cue.from + SHORTEST.cue),
					most,
				)
				editCue(cue.id, `trimmed a subtitle`, { to: end })
				// The last moment it is still there to be seen.
				return tenth(end - 0.1)
			}
		}
		const head = time() ?? cue.from
		const long = cue.to - cue.from
		return (by, free) => {
			const wanted = cue.from + by
			const from = within(
				tenth(wanted + pulled([wanted, wanted + long], to, free)),
				least,
				tenth(most - long),
			)
			editCue(cue.id, `moved a subtitle`, { from, to: tenth(from + long) })
			return tenth(head + from - cue.from)
		}
	}
	const holdCut = (index: number): Held => {
		const disc = getDisc()
		const at = disc.chapters[index]?.at ?? 0
		const least = (disc.chapters[index - 1]?.at ?? 0) + SHORTEST.chapter
		const most = chapterEnd(disc, index) - SHORTEST.chapter
		const to = disc.cues.flatMap((cue) => [cue.from, cue.to])
		return (by, free) => {
			const wanted = at + by
			const cut = within(
				tenth(wanted + pulled([wanted], to, free)),
				tenth(least),
				tenth(most),
			)
			editChapter(index, cut)
			return cut
		}
	}

	const onPress = (event: PointerEvent): void => {
		held = undefined
		if (event.button !== 0 || !(event.target instanceof Element)) return
		const cut = event.target.closest(`[data-cut]`)?.getAttribute(`data-cut`)
		if (cut) {
			const index = Number(cut)
			letGo()
			follow(getDisc().chapters[index]?.at ?? 0)
			held = holdCut(index)
			return
		}
		const at = timeAt(event.clientX)
		const pressed = event.target.closest(`[data-cue]`)?.getAttribute(`data-cue`)
		const cue = getDisc().cues.find((each) => each.id === pressed)
		letGo()
		if (cue === undefined) {
			follow(at)
			held = (by) => {
				const { from, to } = getDisc()
				return within(tenth(at + by), from, tenth(to - 0.1))
			}
			return
		}
		const end = event.target.closest(`[data-end]`)?.getAttribute(`data-end`)
		const last = tenth(cue.to - 0.1)
		follow(
			end === `from`
				? cue.from
				: end === `to`
					? last
					: within(at, cue.from, last),
		)
		takeCue()
		held = holdCue(cue, end)
	}
	const drop = (): void => {
		letGo()
		setGuides([])
		held = undefined
	}
	const dragging = (): DragOptions => ({
		surface: `desk`,
		axis: `x`,
		enabled: () => held !== undefined,
		onMove: ({ dx }, event) => {
			const head = held?.(dx * scale(), event?.altKey ?? false)
			if (head !== undefined) follow(head)
		},
		onEnd: drop,
		onCancel: drop,
	})
	onCleanup(() => {
		line?.removeEventListener(`pointerdown`, onPress)
		dragged?.dispose()
		dispose(guideAtoms, id)
	})

	/** A tenth of a second for each press of an arrow, and one with Shift. */
	const nudge = (
		event: KeyboardEvent,
		hold: () => Held,
		from: number,
	): void => {
		const way =
			event.key === `ArrowLeft` ? -1 : event.key === `ArrowRight` ? 1 : 0
		if (way === 0) return
		event.preventDefault()
		follow(from)
		const head = hold()(way * (event.shiftKey ? 1 : 0.1), true)
		if (head !== undefined) follow(head)
	}

	return (
		<disc-timeline
			class={css.class}
			role="group"
			aria-label="The feature"
			ref={(element) => {
				if (element === line) return
				line?.removeEventListener(`pointerdown`, onPress)
				dragged?.dispose()
				line = element
				// Ahead of the drag, which asks at once whether there is one.
				element?.addEventListener(`pointerdown`, onPress)
				dragged = element === null ? undefined : drag(element, dragging())
			}}
		>
			<input
				type="range"
				aria-label="Moment in the feature"
				aria-valuetext={said()}
				min={getDisc().from}
				max={getDisc().to - 0.1}
				step={0.1}
				value={time() ?? getDisc().from}
				onInput={(event) => {
					follow(event.currentTarget.valueAsNumber)
				}}
			/>
			<time-chapters>
				{getDisc().chapters.map((chapter, index) => (
					<time-chapter
						key={chapter.name}
						style={{
							left: share(getDisc(), chapter.at),
							right: `calc(100% - ${share(getDisc(), chapterEnd(getDisc(), index))})`,
						}}
					>
						<small>{chapter.name}</small>
						<img src={STILLS[chapter.name]} alt="" draggable={false} />
					</time-chapter>
				))}
				{getDisc().chapters.map((chapter, index) =>
					index === 0 ? null : (
						<button
							key={chapter.name}
							type="button"
							data-cut={index}
							aria-label={`Start of ${chapter.name}, ${clock(chapter.at)}`}
							style={{ left: share(getDisc(), chapter.at) }}
							onKeyDown={(event) => {
								nudge(event, () => holdCut(index), chapter.at)
							}}
							onKeyUp={letGo}
						/>
					),
				)}
			</time-chapters>
			<time-cues>
				{getDisc().cues.map((cue) => (
					<button
						key={cue.id}
						type="button"
						data-content=""
						data-cue={cue.id}
						aria-pressed={current() === cue.id}
						aria-label={`${clock(cue.from)} to ${clock(cue.to)}: ${cue.words}`}
						style={{
							left: share(getDisc(), cue.from),
							right: `calc(100% - ${share(getDisc(), cue.to)})`,
						}}
						onClick={(event) => {
							// From the keys: a pointer has already gone where it pressed.
							if (event.detail === 0) {
								follow(cue.from)
								takeCue()
							}
						}}
						onKeyDown={(event) => {
							nudge(event, () => holdCue(cue, null), time() ?? cue.from)
						}}
						onKeyUp={letGo}
					>
						<span>{cue.words}</span>
						<cue-end data-end="from" />
						<cue-end data-end="to" />
					</button>
				))}
			</time-cues>
			{getGuides().map(({ at }) => (
				<time-guide key="at" style={{ left: share(getDisc(), at) }} />
			))}
			{time() === undefined ? null : (
				<time-head style={{ left: share(getDisc(), time() ?? 0) }} />
			)}
		</disc-timeline>
	)
}
