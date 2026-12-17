import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { FormChoice } from "../desk/FormChoice.tsx"
import { FormColumn } from "../desk/FormColumn.tsx"
import { FormField } from "../desk/FormField.tsx"
import { FormNumber } from "../desk/FormNumber.tsx"
import { FormPair } from "../desk/FormPair.tsx"
import { FormRow } from "../desk/FormRow.tsx"
import type { Cue, Goal, Layer } from "./disc-data.ts"
import {
	chapterEnd,
	clock,
	cueAt,
	goalName,
	PICTURE_HEIGHT,
	PICTURE_WIDTH,
	STILLS,
} from "./disc-data.ts"
import type { Side } from "./disc-state.ts"
import {
	discSelector,
	editChapter,
	editCue,
	editLayer,
	editLook,
	follow,
	layerAtom,
	letGo,
	menuNamed,
	openPart,
	partsAtom,
	pressAtom,
	show,
	showingAtom,
} from "./disc-state.ts"
import type { DiscLine } from "./DiscList.tsx"
import { DiscList } from "./DiscList.tsx"
import css from "./DiscWords.module.css"

function same(a: Goal | undefined, b: Goal): boolean {
	return JSON.stringify(a) === JSON.stringify(b)
}

/** The layers of a menu, front to back. */
function LayerList(props: { menu: string }): SpaElement {
	const getDisc = useGetter(discSelector)
	const getId = useGetter(layerAtom)
	const lines = (): DiscLine[] =>
		(menuNamed(getDisc(), props.menu)?.layers ?? [])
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
			}))
	return <DiscList lines={lines()} />
}

/** The layer in hand, as figures. The picture has handles for all of them. */
function LayerNumbers(props: { menu: string; layer: Layer }): SpaElement {
	const change = (deed: string, what: Partial<Layer>): void => {
		const { id, words } = props.layer
		editLayer(props.menu, id, `${deed} ${words}`, what)
	}
	return (
		<FormColumn>
			{props.layer.kind === `button` || props.layer.kind === `label` ? (
				<>
					<FormRow label="says">
						<FormField
							name="layer-words"
							label="What it says"
							value={props.layer.words}
							onChange={(words) => {
								change(`rewrote`, { words })
							}}
						/>
					</FormRow>
					<FormRow label="type">
						<FormNumber
							label="Size of the type"
							unit="px"
							min={12}
							max={96}
							value={props.layer.size}
							onChange={(size) => {
								change(`set`, { size })
							}}
							onSettle={letGo}
						/>
					</FormRow>
				</>
			) : null}
			<FormRow label="place">
				<FormPair>
					<FormNumber
						label="Across"
						mark="x"
						max={PICTURE_WIDTH - props.layer.width}
						value={props.layer.x}
						onChange={(x) => {
							change(`moved`, { x })
						}}
						onSettle={letGo}
					/>
					<FormNumber
						label="Down"
						mark="y"
						max={PICTURE_HEIGHT - props.layer.height}
						value={props.layer.y}
						onChange={(y) => {
							change(`moved`, { y })
						}}
						onSettle={letGo}
					/>
				</FormPair>
			</FormRow>
			<FormRow label="size">
				<FormPair>
					<FormNumber
						label="Width"
						mark="w"
						min={16}
						max={PICTURE_WIDTH - props.layer.x}
						value={props.layer.width}
						onChange={(width) => {
							change(`sized`, { width })
						}}
						onSettle={letGo}
					/>
					<FormNumber
						label="Height"
						mark="h"
						min={16}
						max={PICTURE_HEIGHT - props.layer.y}
						value={props.layer.height}
						onChange={(height) => {
							change(`sized`, { height })
						}}
						onSettle={letGo}
					/>
				</FormPair>
			</FormRow>
		</FormColumn>
	)
}

/** Where a button leads, or the still a picture shows. */
function LayerGoal(props: { menu: string; layer: Layer }): SpaElement {
	const getDisc = useGetter(discSelector)
	const change = (deed: string, what: Partial<Layer>): void => {
		const { id, words } = props.layer
		editLayer(props.menu, id, `${deed} ${words}`, what)
		letGo()
	}
	const goals = (): Goal[] => [
		...getDisc().menus.map(({ id }) => ({ menu: id })),
		...getDisc().chapters.map((_, chapter) => ({ chapter })),
	]
	const lines = (): DiscLine[] =>
		props.layer.kind === `art`
			? Object.entries(STILLS).map(([name, still]) => ({
					id: name,
					still,
					words: name,
					current: props.layer.still === name,
					onClick: () => {
						change(`changed`, { still: name })
					},
				}))
			: goals().map((goal) => ({
					id: goalName(goal),
					lead: `menu` in goal ? `menu` : `chapter`,
					words: goalName(goal),
					current: same(props.layer.goal, goal),
					onClick: () => {
						change(`led`, { goal })
					},
				}))
	return <DiscList lines={lines()} />
}

function CueList(props: { time: number }): SpaElement {
	const getDisc = useGetter(discSelector)
	const lines = (): DiscLine[] =>
		getDisc().cues.map(({ id, from, words }) => ({
			id,
			lead: clock(from),
			words,
			current: cueAt(getDisc(), props.time)?.id === id,
			onClick: () => {
				show({ time: from })
			},
		}))
	return <DiscList lines={lines()} />
}

/** Where each chapter starts. The first starts where the feature does. */
function ChapterNumbers(): SpaElement {
	const getDisc = useGetter(discSelector)
	return (
		<FormColumn>
			{getDisc().chapters.map((chapter, index) => (
				<FormRow key={chapter.name} label={chapter.name}>
					<FormNumber
						label={`Start of ${chapter.name}`}
						mark="from"
						unit="s"
						step={0.1}
						min={
							index === 0
								? chapter.at
								: (getDisc().chapters[index - 1]?.at ?? 0) + 1
						}
						max={index === 0 ? chapter.at : chapterEnd(getDisc(), index) - 1}
						value={chapter.at}
						onChange={(at) => {
							editChapter(index, at)
						}}
						onSettle={letGo}
					/>
				</FormRow>
			))}
		</FormColumn>
	)
}

/** The subtitle on screen, in figures. */
function CueNumbers(props: { time: number }): SpaElement {
	const getDisc = useGetter(discSelector)
	const cue = (): Cue | undefined => cueAt(getDisc(), props.time)
	const beside = (by: -1 | 1): Cue | undefined => {
		const { cues } = getDisc()
		return cues[cues.findIndex(({ id }) => id === cue()?.id) + by]
	}
	const change = (deed: string, what: Partial<Cue>): void => {
		editCue(cue()?.id ?? ``, `${deed} a subtitle`, what)
	}
	return (
		<FormColumn>
			{cue() === undefined ? (
				<FormRow label={`nothing is said at ${clock(props.time)}`} />
			) : (
				<>
					<FormRow label="says">
						<FormField
							name="cue-words"
							label="What the subtitle says"
							value={cue()?.words ?? ``}
							onChange={(words) => {
								change(`rewrote`, { words })
							}}
						/>
					</FormRow>
					<FormRow label="comes">
						<FormNumber
							label="When it comes"
							unit="s"
							step={0.1}
							min={beside(-1)?.to ?? getDisc().from}
							max={(cue()?.to ?? 0) - 0.3}
							value={cue()?.from ?? 0}
							onChange={(from) => {
								// The head keeps to the subtitle, or it would leave the hand.
								if (from > props.time) follow(from)
								change(`trimmed`, { from })
							}}
							onSettle={letGo}
						/>
					</FormRow>
					<FormRow label="goes">
						<FormNumber
							label="When it goes"
							unit="s"
							step={0.1}
							min={(cue()?.from ?? 0) + 0.3}
							max={beside(1)?.from ?? getDisc().to}
							value={cue()?.to ?? 0}
							onChange={(to) => {
								if (to <= props.time) follow(Math.round(to * 10 - 1) / 10)
								change(`trimmed`, { to })
							}}
							onSettle={letGo}
						/>
					</FormRow>
				</>
			)}
		</FormColumn>
	)
}

/** How every subtitle looks. */
function LookNumbers(): SpaElement {
	const getDisc = useGetter(discSelector)
	return (
		<FormColumn>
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
					[`size`, `type`, `px`, 16, 64],
					[`y`, `down`, `px`, 0, 440],
					[`outline`, `outline`, `px`, 0, 8],
					[`shadow`, `shadow`, `px`, 0, 12],
					[`ground`, `ground`, `%`, 0, 100],
				] as const
			).map(([name, label, unit, min, max]) => (
				<FormRow key={name} label={label}>
					<FormNumber
						label={label}
						unit={unit}
						min={min}
						max={max}
						value={getDisc().look[name]}
						onChange={(value) => {
							editLook(`restyled the subtitles`, { [name]: value })
						}}
						onSettle={letGo}
					/>
				</FormRow>
			))}
		</FormColumn>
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
	return <DiscList lines={lines()} />
}

type Part = { id: string; name: string; view: () => SpaElement }

/** One side of the words: its parts as a pivot's headings, and the open one. */
function WordsSide(props: {
	mode: string
	side: Side
	parts: Part[]
}): SpaElement {
	const getParts = useGetter(partsAtom)
	const part = (): Part => {
		const open = getParts().open[`${props.mode}/${props.side}`]
		return props.parts.find(({ id }) => id === open) ?? (props.parts[0] as Part)
	}
	return (
		<words-side
			data-side={props.side}
			data-front={getParts().front === props.side ? `` : undefined}
		>
			<nav>
				{props.parts.map(({ id, name }) => (
					<button
						key={id}
						type="button"
						aria-current={part().id === id ? `true` : undefined}
						onClick={(event) => {
							openPart(props.mode, props.side, id)
							event.currentTarget.scrollIntoView({
								block: `nearest`,
								inline: `nearest`,
							})
						}}
					>
						{name}
					</button>
				))}
			</nav>
			<words-part key={`${props.mode}/${part().id}`}>
				{part().view()}
			</words-part>
		</words-side>
	)
}

/**
 * Everything about the disc that is not its picture, in two sides: what
 * there is, and what is in hand. With room they stand beside each other, or
 * one over the other, each with its parts as a pivot. Without it they fold
 * into one pivot, and whatever was last taken in hand is in front. No part
 * is ever off the side of the window.
 */
export function DiscWords(): SpaElement {
	const getDisc = useGetter(discSelector)
	const getShowing = useGetter(showingAtom)
	const getId = useGetter(layerAtom)
	const menu = (): string | undefined => {
		const showing = getShowing()
		return `menu` in showing ? showing.menu : undefined
	}
	const time = (): number => {
		const showing = getShowing()
		return `time` in showing ? showing.time : 0
	}
	const layer = (): Layer | undefined =>
		menuNamed(getDisc(), menu())?.layers.find(({ id }) => id === getId())
	const mode = (): string => (menu() === undefined ? `time` : `menu`)
	const discs: Part = { id: `discs`, name: `discs`, view: () => <Pressings /> }
	const what = (): Part[] =>
		menu() === undefined
			? [
					{
						id: `cues`,
						name: `subtitles`,
						view: () => <CueList time={time()} />,
					},
					{ id: `chapters`, name: `chapters`, view: () => <ChapterNumbers /> },
				]
			: [
					{
						id: `layers`,
						name: `layers`,
						view: () => <LayerList menu={menu() ?? ``} />,
					},
				]
	const hand = (): Part[] => {
		if (menu() === undefined) {
			return [
				{
					id: `cue`,
					name: `this one`,
					view: () => <CueNumbers time={time()} />,
				},
				{ id: `look`, name: `style`, view: () => <LookNumbers /> },
				discs,
			]
		}
		const held = layer()
		if (held === undefined) return [discs]
		const on = menu() ?? ``
		return [
			{
				id: `layer`,
				name: held.words,
				view: () => <LayerNumbers menu={on} layer={layer() ?? held} />,
			},
			...(held.kind === `button` || held.kind === `art`
				? [
						{
							id: `goal`,
							name: held.kind === `art` ? `shows` : `leads to`,
							view: () => <LayerGoal menu={on} layer={layer() ?? held} />,
						},
					]
				: []),
			discs,
		]
	}
	return (
		// A field left ends that step of the history.
		<disc-words class={css.class} onFocusOut={letGo}>
			<WordsSide mode={mode()} side="what" parts={what()} />
			<WordsSide mode={mode()} side="hand" parts={hand()} />
		</disc-words>
	)
}
