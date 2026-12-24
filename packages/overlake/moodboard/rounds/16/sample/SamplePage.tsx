import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount, useGetter, useSetter } from "@atom.io/spa"

import { LoadingText } from "../../../../src/LoadingText.tsx"
import { NoiseGrain } from "../../../../src/NoiseGrain.tsx"
import { PageHeader } from "../../../../src/PageHeader.tsx"
import { ProgressBar } from "../../../../src/ProgressBar.tsx"
import { PushButton } from "../../../../src/PushButton.tsx"
import { ToggleSwitch } from "../../../../src/ToggleSwitch.tsx"
import { InkLoader } from "./InkLoader.tsx"
import { InkSwitch } from "./InkSwitch.tsx"
import type { Dials, FlatName, SpinName } from "./loaders.ts"
import css from "./SamplePage.module.css"
import type { SwitchName } from "./switches.ts"
import { leftAtom, toldAtom, wantedAtom } from "./told.ts"

const own = window.frameElement as HTMLElement | null
/** What the card is about, as its frame says. */
const asked = {
	view: own?.dataset[`view`] ?? `switch`,
	look: own?.dataset[`look`] ?? `meet`,
}

type Row = { header: string; on?: true; disabled?: true }
const SETTINGS: Row[] = [
	{ header: `Rain in the next hour`, on: true },
	{ header: `Late trains` },
	{ header: `Letters from anyone`, on: true },
	{ header: `Quiet after ten`, disabled: true },
]
const LETTERS = [
	[`Ana Ferreira`, `The new timetable`],
	[`Kofi Mensah`, `Proofs for sheet 14`],
	[`Lin Wei`, `Keys to Studio B`],
	[`Lars Holm`, `Lunch on Friday?`],
]

/** How long it loads and rests by itself. */
const SPELLS = [9000, 4500]

/** A page with the thing in question on it, large and then in use. */
export function SamplePage(): SpaElement {
	const getTold = useGetter(toldAtom)
	const isNow = (): boolean => getTold().isNow
	const speed = (): number => getTold().dials.speed / 100
	const dials = (): Dials => {
		const { stroke, ink, change, keep, times } = getTold().dials
		return {
			stroke: stroke / 100,
			ink: ink / 100,
			change: change / 100,
			keep: keep / 100,
			times,
		}
	}
	const getLeft = useGetter(leftAtom)
	const setLeft = useSetter(leftAtom)
	const isWanted = useGetter(wantedAtom)
	const setWanted = useSetter(wantedAtom)

	// It loads and rests in turn, until somebody presses the button.
	let timer = 0
	const spell = (wanted: boolean): void => {
		setWanted(wanted)
		timer = window.setTimeout(
			() => {
				spell(!wanted)
			},
			SPELLS[wanted ? 0 : 1],
		)
	}
	onMount(() => {
		if (asked.view !== `switch`) spell(true)
	})
	onCleanup(() => {
		clearTimeout(timer)
	})
	const press = (): void => {
		clearTimeout(timer)
		setWanted(!isWanted())
	}

	/** The one that was chosen, wherever another is not being tried. */
	const look = (): SwitchName =>
		isNow() || asked.view !== `switch` ? `nudge` : (asked.look as SwitchName)
	const turner = (row: Row) =>
		isNow() && asked.view === `set` ? (
			<ToggleSwitch
				key={`now ${row.header}`}
				header={row.header}
				defaultChecked={row.on}
				disabled={row.disabled}
			/>
		) : (
			<InkSwitch
				key={`${look()} ${row.header}`}
				look={look()}
				header={row.header}
				speed={speed()}
				{...(row.on ? { defaultOn: true } : {})}
				{...(row.disabled ? { disabled: true } : {})}
			/>
		)
	const loader = (
		name: FlatName | SpinName,
		width?: number,
		onLeft?: (seconds: number) => void,
	) =>
		isNow() ? (
			// It takes no room when it is done, so its room is kept.
			<sample-now
				style={{
					display: `block`,
					"min-width": width === undefined ? `0` : `${width}px`,
					"min-height": `var(--space-1)`,
				}}
			>
				{isWanted() ? <ProgressBar label="loading" /> : null}
			</sample-now>
		) : (
			<InkLoader
				look={name}
				wanted={isWanted()}
				speed={speed()}
				dials={dials()}
				{...(width === undefined ? {} : { width })}
				{...(onLeft ? { onLeft } : {})}
			/>
		)
	const letters = (count: number) => (
		<ul>
			{LETTERS.slice(0, count).map(([from, about]) => (
				<li key={about}>
					<strong>
						<LoadingText loading={isWanted()} look="bars">
							{from}
						</LoadingText>
					</strong>
					<small>
						<LoadingText loading={isWanted()} look="bars">
							{about}
						</LoadingText>
					</small>
				</li>
			))}
		</ul>
	)
	const button = () => (
		<sample-press>
			<PushButton onClick={press}>{isWanted() ? `Stop` : `Refresh`}</PushButton>
		</sample-press>
	)

	const views: Record<string, () => SpaElement> = {
		switch: () => (
			<>
				<PageHeader application="Overlake" title="alerts" />
				<sample-large>
					<InkSwitch
						key={look()}
						look={look()}
						header="Three times the size"
						speed={speed()}
						scale={3}
						defaultOn
						shows
					/>
				</sample-large>
				<sample-rows>{SETTINGS.map(turner)}</sample-rows>
			</>
		),
		flat: () => (
			<>
				<sample-top>{loader(asked.look as FlatName)}</sample-top>
				<PageHeader application="Post" title="letters" />
				<sample-columns>
					<div>
						{letters(4)}
						{button()}
					</div>
					<div>
						<sample-large>{loader(asked.look as FlatName)}</sample-large>
					</div>
				</sample-columns>
			</>
		),
		set: () => (
			<>
				<sample-top>{loader(`cut`)}</sample-top>
				<PageHeader application="Post" title="letters" />
				<sample-columns>
					<div>
						<sample-line>
							{loader(`counter`, 40)}
							<strong>{isWanted() ? `Loading` : `Up to date`}</strong>
							<small>4 letters</small>
						</sample-line>
						{letters(4)}
						{button()}
					</div>
					<div>
						<sample-line>
							{loader(`again`, 40, (seconds) => {
								setLeft(Math.ceil(seconds))
							})}
							<strong>{isWanted() ? `No connection` : `Connected`}</strong>
							<small>
								{isWanted()
									? getLeft() === 0
										? `trying again`
										: `next try in ${getLeft()} s`
									: `2 new letters`}
							</small>
						</sample-line>
						<sample-large>{loader(`five`)}</sample-large>
						<sample-rows>{SETTINGS.slice(0, 3).map(turner)}</sample-rows>
					</div>
				</sample-columns>
			</>
		),
	}
	return (
		<sample-page class={css.class} data-view={asked.view}>
			<NoiseGrain />
			{(views[asked.view] ?? views[`switch`]!)()}
		</sample-page>
	)
}
