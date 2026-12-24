import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import {
	FormButton,
	FormChoice,
	FormColumn,
	FormField,
	FormNumber,
	FormPair,
	FormRow,
	FormSwitch,
} from "overlake/desk"

import { within } from "../model/boxes.ts"
import type { Cue, CueLook, Disc, Track } from "../model/disc.ts"
import { clock, toOneLine, toLines } from "../model/disc.ts"
import {
	cueAtom,
	discSelector,
	edit,
	editTrack,
	letGo,
	trackInHandSelector,
} from "./disc-state.ts"
import { LineList } from "./LineList.tsx"
import { addCue, goTo, importCues } from "./track-deeds.ts"
import css from "./CueHand.module.css"

/** The subtitle in hand, all of them, and how they look. */
export function CueHand(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getTrack = useGetter(trackInHandSelector) as () => Track | undefined
	const getCue = useGetter(cueAtom)
	const setCue = useSetter(cueAtom)
	const cue = (): Cue | undefined =>
		getTrack()?.cues.find(({ id }) => id === getCue())
	const look = (change: Partial<CueLook>): void => {
		edit(
			`changed the subtitles`,
			`look/${Object.keys(change).join()}`,
			(disc) => ({
				...disc,
				look: { ...disc.look, ...change },
			}),
		)
	}
	const change = (what: Partial<Cue>): void => {
		const { id } = cue()!
		editTrack(
			getTrack()!,
			`changed a subtitle`,
			`${id}/${Object.keys(what).join()}`,
			(track) => ({
				...track,
				cues: track.cues.map((each) =>
					each.id === id ? { ...each, ...what } : each,
				),
			}),
		)
	}
	return (
		<cue-hand class={css.class}>
			<FormColumn>
				{cue() === undefined ? null : (
					<>
						<FormRow label="says">
							<FormField
								name="cue-words"
								label="What the subtitle says"
								value={toOneLine(cue()!.words)}
								onChange={(line) => change({ words: toLines(line) })}
							/>
						</FormRow>
						<FormRow label="from, to">
							<FormPair>
								<FormNumber
									label="When it comes"
									step={0.1}
									min={0}
									max={cue()!.to - 0.3}
									value={cue()!.from}
									onChange={(from) => change({ from })}
									onSettle={letGo}
								/>
								<FormNumber
									label="When it goes"
									step={0.1}
									min={cue()!.from + 0.3}
									value={cue()!.to}
									onChange={(to) => change({ to })}
									onSettle={letGo}
								/>
							</FormPair>
						</FormRow>
					</>
				)}
				<FormRow label="type">
					<FormPair>
						<FormNumber
							label="Size of the subtitles"
							min={24}
							max={90}
							value={getDisc()?.look.size ?? 44}
							onChange={(size) => look({ size })}
							onSettle={letGo}
						/>
						<FormNumber
							label="How far down they are"
							mark="y"
							min={0}
							max={680}
							value={getDisc()?.look.y ?? 600}
							onChange={(y) => look({ y: within(y, 0, 680) })}
							onSettle={letGo}
						/>
					</FormPair>
				</FormRow>
				<FormRow label="set">
					<FormChoice
						label="Where subtitles are set"
						options={[`left`, `center`, `right`]}
						value={getDisc()?.look.align ?? `center`}
						onChange={(align) => look({ align })}
					/>
				</FormRow>
				<FormRow label="ground">
					<FormChoice
						label="What sets subtitles off from the picture"
						options={[`outline`, `plate`]}
						value={getDisc()?.look.ground ?? `outline`}
						onChange={(ground) => look({ ground })}
					/>
				</FormRow>
				<FormRow label="on at first">
					<FormSwitch
						name="cues-on"
						label="Whether subtitles are on until they are turned off"
						value={getDisc()?.look.on ?? false}
						onChange={(on) => look({ on })}
					/>
				</FormRow>
				<FormRow>
					<FormPair>
						<FormButton onClick={addCue}>add</FormButton>
						<FormButton onClick={importCues}>import</FormButton>
					</FormPair>
				</FormRow>
			</FormColumn>
			<LineList
				label="Subtitles"
				lines={(getTrack()?.cues ?? []).slice(0, 400).map((each) => ({
					id: each.id,
					lead: clock(each.from),
					words: toOneLine(each.words),
					current: each.id === getCue(),
					onPress: () => {
						letGo()
						setCue(each.id)
						goTo(each.from)
					},
				}))}
			/>
		</cue-hand>
	)
}
