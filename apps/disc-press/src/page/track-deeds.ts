/** What can be done to a track. */
import { getState, setState } from "atom.io"

import { within } from "../model/boxes.ts"
import type { Chapter, Cue, Track } from "../model/disc.ts"
import { newId } from "../model/disc.ts"
import { readSubtitles } from "../model/subtitles.ts"
import {
	cueAtom,
	editTrack,
	momentAtom,
	rollingAtom,
	trackInHandSelector,
} from "./disc-state.ts"
import { pickFiles, troubleAtom } from "./link.ts"

const now = (): Track | undefined =>
	getState(trackInHandSelector) as Track | undefined

export function goTo(time: number): void {
	const track = now()
	if (track === undefined) return
	setState(momentAtom, within(time, track.from, track.to - 0.05))
}

export function step(by: number): void {
	setState(rollingAtom, false)
	goTo(getState(momentAtom) + by)
}

export function roll(): void {
	const track = now()
	if (track === undefined) return
	if (getState(momentAtom) >= track.to - 0.1) goTo(track.from)
	setState(rollingAtom, (rolling) => !rolling)
}

export function addChapter(): void {
	const track = now()
	if (track === undefined) return
	const at = Math.round(getState(momentAtom) * 10) / 10
	if (track.chapters.some((chapter) => Math.abs(chapter.at - at) < 1)) return
	const chapter: Chapter = {
		id: newId(),
		name: `chapter ${track.chapters.length + 1}`,
		at,
	}
	editTrack(track, `added a chapter`, undefined, (each) => ({
		...each,
		chapters: [...each.chapters, chapter].sort((a, b) => a.at - b.at),
	}))
}

export function removeChapter(id: string): void {
	const track = now()
	// A track always begins with one.
	if (track === undefined || track.chapters[0]?.id === id) return
	editTrack(track, `removed a chapter`, undefined, (each) => ({
		...each,
		chapters: each.chapters.filter((chapter) => chapter.id !== id),
	}))
}

/** Have a track begin, or end, at the moment that is looked at. */
export function trim(end: `from` | `to`): void {
	const track = now()
	if (track === undefined) return
	const time = Math.round(getState(momentAtom) * 10) / 10
	if (end === `from` ? time > track.to - 1 : time < track.from + 1) return
	editTrack(track, `trimmed ${track.name}`, undefined, (each) =>
		trimmed({ ...each, [end]: time }),
	)
}

/** A track's chapters, brought inside where it begins and ends. */
export function trimmed(track: Track): Track {
	const inside = track.chapters.filter(({ at }) => at < track.to - 0.5)
	const first = inside.findLast(({ at }) => at <= track.from) ?? inside[0]
	return {
		...track,
		chapters: [
			{ ...(first ?? { id: newId(), name: `start` }), at: track.from },
			...inside.filter(({ at, id }) => at > track.from && id !== first?.id),
		],
	}
}

export function addCue(): void {
	const track = now()
	if (track === undefined) return
	const from = Math.round(getState(momentAtom) * 10) / 10
	const next = track.cues.find((cue) => cue.to > from)
	if (next !== undefined && next.from < from + 0.5) return
	const cue: Cue = {
		id: newId(),
		from,
		to: Math.min(from + 2.5, next?.from ?? track.to, track.to),
		words: `words`,
	}
	editTrack(track, `added a subtitle`, undefined, (each) => ({
		...each,
		cues: [...each.cues, cue].sort((a, b) => a.from - b.from),
	}))
	setState(cueAtom, cue.id)
}

export function removeCue(id: string): void {
	const track = now()
	if (track === undefined) return
	editTrack(track, `removed a subtitle`, undefined, (each) => ({
		...each,
		cues: each.cues.filter((cue) => cue.id !== id),
	}))
	setState(cueAtom, undefined)
}

/** Take the subtitles from a file, in place of those there are. */
export function importCues(): void {
	pickFiles(`.srt,text/plain`, ([file]) => {
		const track = now()
		if (file === undefined || track === undefined) return
		void file.text().then((text) => {
			const cues = readSubtitles(text, newId)
			if (cues.length === 0) {
				setState(troubleAtom, `there are no subtitles in ${file.name}`)
				return
			}
			editTrack(track, `took ${cues.length} subtitles`, undefined, (each) => ({
				...each,
				cues,
			}))
		})
	})
}
