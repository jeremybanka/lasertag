import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { FormChoice } from "../desk/FormChoice.tsx"
import { FormColumn } from "../desk/FormColumn.tsx"
import { FormField } from "../desk/FormField.tsx"
import { FormRow } from "../desk/FormRow.tsx"
import { FormSlider } from "../desk/FormSlider.tsx"
import type { Goal, Layer } from "./disc-data.ts"
import {
	chapterAt,
	chapterEnd,
	clock,
	cueAt,
	goalName,
	PICTURE_HEIGHT,
	PICTURE_WIDTH,
	STILLS,
} from "./disc-data.ts"
import {
	discSelector,
	edit,
	editCue,
	editLayer,
	editLook,
	layerAtom,
	letGo,
	menuNamed,
	pressAtom,
	show,
	showingAtom,
} from "./disc-state.ts"
import type { DiscLine } from "./DiscList.tsx"
import { DiscList } from "./DiscList.tsx"
import css from "./DiscWords.module.css"

type Measure = `height` | `size` | `width` | `x` | `y`
const MEASURES: [
	name: Measure,
	label: string,
	most: (layer: Layer) => number,
][] = [
	[`x`, `across`, (layer) => PICTURE_WIDTH - layer.width],
	[`y`, `down`, (layer) => PICTURE_HEIGHT - layer.height],
	[`width`, `width`, (layer) => PICTURE_WIDTH - layer.x],
	[`height`, `height`, (layer) => PICTURE_HEIGHT - layer.y],
]

function same(a: Goal | undefined, b: Goal): boolean {
	return JSON.stringify(a) === JSON.stringify(b)
}

/** The layers of a menu, front to back, and the one in hand. */
function MenuWords(props: { menu: string }): SpaElement {
	const getDisc = useGetter(discSelector)
	const getId = useGetter(layerAtom)
	const layers = (): Layer[] => menuNamed(getDisc(), props.menu)?.layers ?? []
	const layer = (): Layer | undefined =>
		layers().find(({ id }) => id === getId())
	const change = (deed: string, what: Partial<Layer>): void => {
		const now = layer()
		if (now) editLayer(props.menu, now.id, `${deed} ${now.words}`, what)
	}
	const goals = (): Goal[] => [
		...getDisc().menus.map(({ id }) => ({ menu: id })),
		...getDisc().chapters.map((_, chapter) => ({ chapter })),
	]
	const leads = (): DiscLine[] =>
		goals().map((goal) => ({
			id: goalName(goal),
			lead: `menu` in goal ? `menu` : `chapter`,
			words: goalName(goal),
			current: same(layer()?.goal, goal),
			onClick: () => {
				change(`led`, { goal })
				letGo()
			},
		}))
	const pictures = (): DiscLine[] =>
		Object.entries(STILLS).map(([name, still]) => ({
			id: name,
			still,
			words: name,
			current: layer()?.still === name,
			onClick: () => {
				change(`changed`, { still: name })
				letGo()
			},
		}))

	return (
		<>
			<words-part>
				<DiscList
					title="layers"
					lines={layers()
						.toReversed()
						.map(({ id, kind, words, goal }) => ({
							id,
							lead: kind,
							words,
							tail: goal === undefined ? `` : `to ${goalName(goal)}`,
							current: id === getId(),
							onClick: () => {
								letGo()
								setState(layerAtom, id)
							},
						}))}
				/>
			</words-part>
			{layer() === undefined ? null : (
				<words-part>
					<FormColumn title={layer()?.words ?? ``}>
						{layer()?.kind === `button` || layer()?.kind === `label` ? (
							<>
								<FormRow label="says">
									<FormField
										name="layer-words"
										label="What it says"
										value={layer()?.words ?? ``}
										onChange={(words) => {
											change(`rewrote`, { words })
										}}
									/>
								</FormRow>
								<FormRow label="type">
									<FormSlider
										name="layer-size"
										label="Size of the type"
										min={12}
										max={96}
										value={layer()?.size ?? 0}
										onChange={(size) => {
											change(`set`, { size })
										}}
									/>
								</FormRow>
							</>
						) : null}
						{MEASURES.map(([name, label, most]) => (
							<FormRow key={name} label={label}>
								<FormSlider
									name={`layer-${name}`}
									label={label}
									min={name === `width` || name === `height` ? 16 : 0}
									max={Math.max(17, layer() ? most(layer() as Layer) : 0)}
									value={layer()?.[name] ?? 0}
									onChange={(value) => {
										change(`moved`, { [name]: value })
									}}
								/>
							</FormRow>
						))}
					</FormColumn>
				</words-part>
			)}
			{layer()?.kind === `button` ? (
				<words-part>
					<DiscList title="leads to" lines={leads()} />
				</words-part>
			) : null}
			{layer()?.kind === `art` ? (
				<words-part>
					<DiscList title="shows" lines={pictures()} />
				</words-part>
			) : null}
			<words-part>
				<Pressings />
			</words-part>
		</>
	)
}

/** The subtitles, the one on screen, how they all look, and the footage. */
function FeatureWords(props: { time: number }): SpaElement {
	const getDisc = useGetter(discSelector)
	const cue = () => cueAt(getDisc(), props.time)
	const chapter = (): number => chapterAt(getDisc(), props.time)
	const seconds = (value: number): number => Math.round(value * 10) / 10
	return (
		<>
			<words-part>
				<DiscList
					title="subtitles"
					lines={getDisc().cues.map(({ id, from, words }) => ({
						id,
						lead: clock(from),
						words,
						current: cue()?.id === id,
						onClick: () => {
							show({ time: from })
						},
					}))}
				/>
			</words-part>
			<words-part>
				<FormColumn title={cue() ? `this subtitle` : `none here`}>
					{cue() ? (
						<>
							<FormRow label="says">
								<FormField
									name="cue-words"
									label="What the subtitle says"
									value={cue()?.words ?? ``}
									onChange={(words) => {
										editCue(cue()?.id ?? ``, `rewrote a subtitle`, { words })
									}}
								/>
							</FormRow>
							<FormRow label="comes">
								<FormSlider
									name="cue-from"
									label="When it comes"
									unit="s"
									min={getDisc().from}
									max={seconds(props.time)}
									step={0.1}
									value={cue()?.from ?? 0}
									onChange={(from) => {
										editCue(cue()?.id ?? ``, `moved a subtitle`, {
											from: seconds(from),
										})
									}}
								/>
							</FormRow>
							<FormRow label="goes">
								<FormSlider
									name="cue-to"
									label="When it goes"
									unit="s"
									min={seconds(props.time + 0.1)}
									max={getDisc().to}
									step={0.1}
									value={cue()?.to ?? 0}
									onChange={(to) => {
										editCue(cue()?.id ?? ``, `moved a subtitle`, {
											to: seconds(to),
										})
									}}
								/>
							</FormRow>
						</>
					) : null}
				</FormColumn>
			</words-part>
			<words-part>
				<FormColumn title="all subtitles">
					<FormRow label="set">
						<FormChoice
							name="cue-align"
							label="Where the words are set"
							options={[`left`, `center`, `right`]}
							value={getDisc().look.align}
							onChange={(align) => {
								editLook(`set the subtitles`, {
									align: align as `center` | `left` | `right`,
								})
								letGo()
							}}
						/>
					</FormRow>
					{(
						[
							[`size`, `type`, 16, 64],
							[`y`, `down`, 20, 430],
							[`outline`, `outline`, 0, 8],
							[`shadow`, `shadow`, 0, 12],
							[`ground`, `ground`, 0, 100],
						] as const
					).map(([name, label, min, max]) => (
						<FormRow key={name} label={label}>
							<FormSlider
								name={`look-${name}`}
								label={label}
								min={min}
								max={max}
								value={getDisc().look[name]}
								onChange={(value) => {
									editLook(`restyled the subtitles`, { [name]: value })
								}}
							/>
						</FormRow>
					))}
				</FormColumn>
			</words-part>
			<words-part>
				<FormColumn title={getDisc().chapters[chapter()]?.name ?? ``}>
					<FormRow label="from">
						<FormSlider
							name="chapter-from"
							label="Where the chapter starts"
							unit="s"
							min={
								(getDisc().chapters[chapter() - 1]?.at ?? getDisc().from) +
								(chapter() > 0 ? 1 : 0)
							}
							max={chapterEnd(getDisc(), chapter()) - 1}
							step={0.1}
							value={getDisc().chapters[chapter()]?.at ?? 0}
							onChange={(at) => {
								const index = chapter()
								edit(`moved a chapter`, `chapter/${index}`, (disc) => ({
									...disc,
									chapters: disc.chapters.map((each, place) =>
										place === index ? { ...each, at: seconds(at) } : each,
									),
								}))
							}}
						/>
					</FormRow>
				</FormColumn>
			</words-part>
			<words-part>
				<Pressings />
			</words-part>
		</>
	)
}

/**
 * Every disc that was pressed. A disc has an id, and an id has a seal, so an
 * edit that is undone is seen to come back to the same disc.
 */
function Pressings(): SpaElement {
	const getPress = useGetter(pressAtom)
	const lines = (): DiscLine[] => {
		const { pressing, done } = getPress()
		const made = done.map(({ id, deed, size }, index) => ({
			id,
			seal: id,
			lead: id,
			words: deed,
			tail: `${size.toFixed(1)} MB`,
			current: index === 0 && pressing === undefined,
		}))
		if (pressing === undefined) return made
		return [
			{
				id: `now`,
				seal: pressing,
				arriving: true,
				lead: pressing,
				words: `pressing`,
			},
			...made.filter(({ id }) => id !== pressing),
		]
	}
	return <DiscList title="discs" lines={lines()} />
}

/**
 * Everything about the disc that is not its picture, as parts that run down
 * and then across, like a newspaper's. As many show as there is room for, and
 * the next is cut by the edge, as a panorama's is, which is what says it can
 * be pulled in. There are no tabs, and no width at which
 * the parts turn into something else.
 */
export function DiscWords(): SpaElement {
	const getShowing = useGetter(showingAtom)
	const menu = (): string | undefined => {
		const showing = getShowing()
		return `menu` in showing ? showing.menu : undefined
	}
	const time = (): number => {
		const showing = getShowing()
		return `time` in showing ? showing.time : 0
	}
	return (
		// A slider let go of, or a field left, ends that step of the history.
		<disc-words class={css.class} onChange={letGo}>
			{menu() === undefined ? (
				<FeatureWords time={time()} />
			) : (
				<MenuWords menu={menu() ?? ``} />
			)}
		</disc-words>
	)
}
