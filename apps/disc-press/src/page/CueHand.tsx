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
import type { Cue, CueLook, Disc, Shadow, Track } from "../model/disc.ts"
import {
	clock,
	cueLine,
	MENU_HEIGHT,
	toLines,
	toOneLine,
} from "../model/disc.ts"
import {
	cueAtom,
	discSelector,
	edit,
	editTrack,
	letGo,
	trackInHandSelector,
} from "./disc-state.ts"
import { ColorLine } from "./ColorLine.tsx"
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
	const shadow = (part: Partial<Shadow>): void => {
		edit(
			`changed the shadow`,
			`shadow/${Object.keys(part).join()}`,
			(disc) => ({
				...disc,
				look: { ...disc.look, shadow: { ...disc.look.shadow, ...part } },
			}),
		)
	}
	/** As far up as one line goes. */
	const highest = (): number =>
		Math.ceil(cueLine(getDisc()?.look ?? { size: 44 }))
	/** The shadow, while there is one. */
	const cast = (): Shadow | undefined => {
		const now = getDisc()?.look
		return now?.ground === `shadow` ? now.shadow : undefined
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
							label="Where their last line ends"
							mark="y"
							min={highest()}
							max={MENU_HEIGHT}
							value={getDisc()?.look.bottom ?? 648}
							onChange={(bottom) =>
								look({ bottom: within(bottom, highest(), MENU_HEIGHT) })
							}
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
						options={[`shadow`, `plate`]}
						value={getDisc()?.look.ground ?? `shadow`}
						onChange={(ground) => look({ ground })}
					/>
				</FormRow>
				{cast() === undefined ? null : (
					<>
						<FormRow label="offset">
							<FormPair>
								<FormNumber
									label="How far right the shadow is"
									mark="x"
									min={-40}
									max={40}
									value={cast()!.x}
									onChange={(x) => shadow({ x })}
									onSettle={letGo}
								/>
								<FormNumber
									label="How far down the shadow is"
									mark="y"
									min={-40}
									max={40}
									value={cast()!.y}
									onChange={(y) => shadow({ y })}
									onSettle={letGo}
								/>
							</FormPair>
						</FormRow>
						<FormRow label="blur, size">
							<FormPair>
								<FormNumber
									label="How soft the shadow is"
									min={0}
									max={60}
									value={cast()!.blur}
									onChange={(blur) => shadow({ blur })}
									onSettle={letGo}
								/>
								<FormNumber
									label="How much larger the shadow is than the letters"
									min={0}
									max={40}
									value={cast()!.spread}
									onChange={(spread) => shadow({ spread })}
									onSettle={letGo}
								/>
							</FormPair>
						</FormRow>
						<FormRow label="strength">
							<FormNumber
								label="How strong the shadow is"
								unit="%"
								min={0}
								max={100}
								value={cast()!.cover}
								onChange={(cover) => shadow({ cover })}
								onSettle={letGo}
							/>
						</FormRow>
						<FormRow label="color">
							<ColorLine
								black
								label="The shadow's color"
								value={cast()!.color}
								onChange={(color) => shadow({ color })}
							/>
						</FormRow>
					</>
				)}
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
