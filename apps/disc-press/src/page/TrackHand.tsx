import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import {
	FormButton,
	FormChoice,
	FormColumn,
	FormField,
	FormNumber,
	FormPair,
	FormRow,
} from "overlake/desk"

import type { Track } from "../model/disc.ts"
import { chapterAt, clock } from "../model/disc.ts"
import {
	editTrack,
	letGo,
	momentAtom,
	trackInHandSelector,
} from "./disc-state.ts"
import { addChapter, goTo, trimmed } from "./track-deeds.ts"
import css from "./TrackHand.module.css"

/** The track in hand, in figures. */
export function TrackHand(): SpaElement {
	const getTrack = useGetter(trackInHandSelector) as () => Track | undefined
	const getMoment = useGetter(momentAtom)
	const change = (deed: string, what: Partial<Track>): void => {
		const track = getTrack()!
		editTrack(track, `${deed} ${track.name}`, Object.keys(what).join(), (now) =>
			trimmed({ ...now, ...what }),
		)
	}
	return (
		<track-hand class={css.class}>
			{getTrack() === undefined ? null : (
				<FormColumn>
					<FormRow label="name">
						<FormField
							name="track-name"
							label="What the track is called"
							value={getTrack()!.name}
							onChange={(name) => change(`named`, { name })}
						/>
					</FormRow>
					<FormRow label="from, to">
						<FormPair>
							<FormNumber
								label="Where it begins"
								unit="s"
								step={0.1}
								min={0}
								max={getTrack()!.to - 1}
								value={getTrack()!.from}
								onChange={(from) => {
									change(`trimmed`, { from })
									goTo(from)
								}}
								onSettle={letGo}
							/>
							<FormNumber
								label="Where it ends"
								unit="s"
								step={0.1}
								min={getTrack()!.from + 1}
								value={getTrack()!.to}
								onChange={(to) => {
									change(`trimmed`, { to })
									goTo(to)
								}}
								onSettle={letGo}
							/>
						</FormPair>
					</FormRow>
					<FormRow label="then">
						<FormChoice
							label="What comes when it is over"
							options={[`menu`, `next`]}
							value={getTrack()!.then}
							onChange={(then) => change(`led`, { then })}
						/>
					</FormRow>
				</FormColumn>
			)}
			{getTrack() === undefined ? null : (
				<FormColumn>
					{getTrack()!.chapters.map((chapter, index) => (
						<FormRow
							key={chapter.id}
							label={clock(chapter.at)}
							remark={
								chapterAt(getTrack()!, getMoment()) === index ? `here` : ``
							}
						>
							<FormField
								name={`chapter-${index + 1}`}
								label={`Chapter ${index + 1}`}
								value={chapter.name}
								onChange={(name) => {
									editTrack(
										getTrack()!,
										`named a chapter`,
										`name/${chapter.id}`,
										(track) => ({
											...track,
											chapters: track.chapters.map((each) =>
												each.id === chapter.id ? { ...each, name } : each,
											),
										}),
									)
								}}
							/>
						</FormRow>
					))}
					<FormRow>
						<FormButton onClick={addChapter}>add chapter</FormButton>
					</FormRow>
				</FormColumn>
			)}
		</track-hand>
	)
}
