import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { atom } from "atom.io"
import { FormChoice } from "overlake/desk"

import { pull, within } from "../model/boxes.ts"
import type { Cue, Track } from "../model/disc.ts"
import { clock } from "../model/disc.ts"
import {
	cueAtom,
	editTrack,
	letGo,
	momentAtom,
	rollingAtom,
	trackInHandSelector,
} from "./disc-state.ts"
import { FilmStrip } from "./FilmStrip.tsx"
import { graspRef } from "./grasp.ts"
import type { Nearness } from "./reel-state.ts"
import { NEARNESS, stretchOf } from "./reel-state.ts"
import css from "./TrackTimeline.module.css"

const lineNearAtom = atom<Nearness>({ key: `lineNear`, default: `all` })
const levelAtom = atom<number | undefined>({ key: `level`, default: undefined })

/** How near, in the screen's pixels, before a time is pulled to another. */
const REACH = 6
/** The least that a subtitle and a chapter last, in seconds. */
const SHORTEST = { cue: 0.3, chapter: 1 }
/** With more subtitles than this in view, they are too small to take hold of. */
const CUES = 60

const tenth = (time: number): number => Math.round(time * 10) / 10

/**
 * A track from end to end: its chapters, with its subtitles under them. The
 * head goes wherever the hand does. Drag the line between two chapters to move
 * the cut, a subtitle to move it, and an end of it to trim it. Times are pulled
 * to each other in passing, and Alt lets them by.
 */
export function TrackTimeline(): SpaElement {
	const getTrack = useGetter(trackInHandSelector) as () => Track | undefined
	const getMoment = useGetter(momentAtom)
	const setMoment = useSetter(momentAtom)
	const setRolling = useSetter(rollingAtom)
	const getCue = useGetter(cueAtom)
	const setCue = useSetter(cueAtom)
	const getNear = useGetter(lineNearAtom)
	const setNear = useSetter(lineNearAtom)
	const getLevel = useGetter(levelAtom)
	const setLevel = useSetter(levelAtom)
	/** Given the seconds it has gone, where the head is then. */
	let held: ((by: number, free: boolean) => number | undefined) | undefined
	let seconds = 0

	const stretch = (): { from: number; to: number } =>
		stretchOf(getTrack() ?? { from: 0, to: 1 }, getMoment(), getNear())
	const share = (time: number): string => {
		const { from, to } = stretch()
		return `${within((time - from) / (to - from), 0, 1) * 100}%`
	}
	const inView = (from: number, to = from): boolean =>
		to > stretch().from && from < stretch().to
	const cues = (): Cue[] => {
		const shown = (getTrack()?.cues ?? []).filter(({ from, to }) =>
			inView(from, to),
		)
		return shown.length > CUES ? [] : shown
	}
	const crowded = (): boolean =>
		cues().length === 0 &&
		(getTrack()?.cues ?? []).some(({ from, to }) => inView(from, to))

	const pulled = (times: number[], to: number[], free: boolean): number => {
		const found = free ? undefined : pull(times, to, REACH * seconds)
		setLevel(found?.at)
		return found?.by ?? 0
	}
	const editCue = (id: string, deed: string, change: Partial<Cue>): void => {
		editTrack(getTrack()!, `${deed} a subtitle`, `${id}/${deed}`, (track) => ({
			...track,
			cues: track.cues.map((cue) =>
				cue.id === id ? { ...cue, ...change } : cue,
			),
		}))
	}
	const holdCue = (cue: Cue, end: string | null | undefined) => {
		const track = getTrack()!
		const at = track.cues.findIndex(({ id }) => id === cue.id)
		const least = track.cues[at - 1]?.to ?? track.from
		const most = track.cues[at + 1]?.from ?? track.to
		const to = [
			...track.chapters.map((chapter) => chapter.at),
			...cues()
				.filter(({ id }) => id !== cue.id)
				.flatMap((each) => [each.from, each.to]),
		]
		const long = cue.to - cue.from
		const head = getMoment()
		return (by: number, free: boolean): number => {
			if (end === `from`) {
				const wanted = cue.from + by
				const from = within(
					tenth(wanted + pulled([wanted], to, free)),
					least,
					cue.to - SHORTEST.cue,
				)
				editCue(cue.id, `trimmed`, { from })
				return from
			}
			if (end === `to`) {
				const wanted = cue.to + by
				const until = within(
					tenth(wanted + pulled([wanted], to, free)),
					cue.from + SHORTEST.cue,
					most,
				)
				editCue(cue.id, `trimmed`, { to: until })
				// The last moment it is still there to be seen.
				return until - 0.05
			}
			const wanted = cue.from + by
			const from = within(
				tenth(wanted + pulled([wanted, wanted + long], to, free)),
				least,
				most - long,
			)
			editCue(cue.id, `moved`, { from, to: from + long })
			return head + from - cue.from
		}
	}
	const holdCut = (index: number) => {
		const track = getTrack()!
		const { at, id } = track.chapters[index]!
		const least = track.chapters[index - 1]!.at + SHORTEST.chapter
		const most = (track.chapters[index + 1]?.at ?? track.to) - SHORTEST.chapter
		const to = cues().flatMap((cue) => [cue.from, cue.to])
		return (by: number, free: boolean): number => {
			const wanted = at + by
			const cut = within(
				tenth(wanted + pulled([wanted], to, free)),
				least,
				most,
			)
			editTrack(track, `moved a chapter`, `chapter/${id}`, (now) => ({
				...now,
				chapters: now.chapters.map((each) =>
					each.id === id ? { ...each, at: cut } : each,
				),
			}))
			return cut
		}
	}

	const line = graspRef({
		axis: `x`,
		onPress: (event) => {
			held = undefined
			const track = getTrack()
			const box = line.now()?.getBoundingClientRect()
			if (track === undefined || box === undefined) return
			if (!(event.target instanceof Element)) return
			letGo()
			setRolling(false)
			// The stretch stays as it is while there is a hand on it.
			const { from, to } = stretch()
			seconds = (to - from) / box.width
			const at = from + (event.clientX - box.left) * seconds
			const cut = event.target.closest(`[data-cut]`)?.getAttribute(`data-cut`)
			const id = event.target.closest(`[data-cue]`)?.getAttribute(`data-cue`)
			const cue = track.cues.find((each) => each.id === id)
			if (cut) {
				setMoment(track.chapters[Number(cut)]!.at)
				held = holdCut(Number(cut))
			} else if (cue !== undefined) {
				const end = event.target.closest(`[data-end]`)?.getAttribute(`data-end`)
				setCue(cue.id)
				setMoment(
					end === `from`
						? cue.from
						: end === `to`
							? cue.to - 0.05
							: within(at, cue.from, cue.to - 0.05),
				)
				held = holdCue(cue, end)
			} else {
				setMoment(within(at, from, to - 0.05))
				held = (by) => at + by
			}
			const move = held
			held = (by, free) => within(move(by, free) ?? at, from, to - 0.05)
		},
		holding: () => held !== undefined,
		onMove: (dx, _dy, event) => {
			const head = held?.(dx * seconds, event?.altKey === true)
			if (head !== undefined) setMoment(head)
		},
		onDrop: () => {
			held = undefined
			letGo()
			setLevel(undefined)
		},
	})

	return (
		<track-timeline class={css.class}>
			<time-near>
				<FormChoice
					label="How much of the track the line is of"
					options={NEARNESS}
					value={getNear()}
					onChange={(near) => setNear(near)}
				/>
				<b>{clock(getMoment())}</b>
				<span>
					{clock(stretch().from)} to {clock(stretch().to)}
				</span>
			</time-near>
			<time-line
				ref={line.ref}
				role="slider"
				aria-label="Moment in the track"
				aria-valuemin={getTrack()?.from}
				aria-valuemax={getTrack()?.to}
				aria-valuenow={getMoment()}
				aria-valuetext={clock(getMoment())}
			>
				<time-chapters>
					{getTrack() === undefined ? null : (
						<FilmStrip
							footage={getTrack()!.footage}
							from={stretch().from}
							to={stretch().to}
							count={16}
						/>
					)}
					{(getTrack()?.chapters ?? []).map((chapter, index) =>
						!inView(chapter.at) && chapter.at !== stretch().from ? null : (
							<time-cut
								key={chapter.id}
								data-cut={index === 0 ? undefined : index}
								style={{ left: share(chapter.at) }}
							>
								<small>{chapter.name}</small>
							</time-cut>
						),
					)}
				</time-chapters>
				<time-cues>
					{crowded() ? <small>look nearer to see the subtitles</small> : null}
					{cues().map((cue) => (
						<time-cue
							key={cue.id}
							data-cue={cue.id}
							data-held={getCue() === cue.id ? `` : undefined}
							style={{
								left: share(cue.from),
								right: `calc(100% - ${share(cue.to)})`,
							}}
						>
							<span>{cue.words}</span>
							<cue-end data-end="from" />
							<cue-end data-end="to" />
						</time-cue>
					))}
				</time-cues>
				{getLevel() === undefined ? null : (
					<time-level style={{ left: share(getLevel()!) }} />
				)}
				<time-head style={{ left: share(getMoment()) }} />
			</time-line>
		</track-timeline>
	)
}
