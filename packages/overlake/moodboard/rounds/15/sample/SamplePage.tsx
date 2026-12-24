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
	look: own?.dataset[`look`] ?? `eye`,
}
const isAgain = asked.look === `again`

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

/** How long it loads and rests by itself. The line comes back at a try. */
const SPELLS = isAgain ? [11_800, 4500] : [9000, 4500]

/** A page with the thing in question on it, large and then in use. */
export function SamplePage(): SpaElement {
	const getTold = useGetter(toldAtom)
	const isNow = (): boolean => getTold().isNow
	const speed = (): number => getTold().dials.speed / 100
	const dials = (): Dials => {
		const { stroke, ink, finer, spread, change, lens } = getTold().dials
		return {
			stroke: stroke / 100,
			ink: ink / 100,
			finer,
			spread: spread / 100,
			change: change / 100,
			lens: lens / 100,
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

	const turner = (row: Row) =>
		isNow() ? (
			<ToggleSwitch
				key={`now ${row.header}`}
				header={row.header}
				defaultChecked={row.on}
				disabled={row.disabled}
			/>
		) : (
			<InkSwitch
				key={row.header}
				look={asked.look as SwitchName}
				header={row.header}
				speed={speed()}
				{...(row.on ? { defaultOn: true } : {})}
				{...(row.disabled ? { disabled: true } : {})}
			/>
		)
	const loader = (width?: number) =>
		isNow() ? (
			// It takes no room when it is done, so its room is kept.
			<sample-now style={{ display: `block`, "min-height": `var(--space-1)` }}>
				{isWanted() ? <ProgressBar label="loading" /> : null}
			</sample-now>
		) : (
			<InkLoader
				look={asked.look as FlatName | SpinName}
				wanted={isWanted()}
				speed={speed()}
				dials={dials()}
				{...(width === undefined ? {} : { width })}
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
			<PushButton onClick={press}>
				{isAgain
					? isWanted()
						? `Reconnect`
						: `Disconnect`
					: isWanted()
						? `Stop`
						: `Refresh`}
			</PushButton>
		</sample-press>
	)

	const views: Record<string, () => SpaElement> = {
		switch: () => (
			<>
				<PageHeader application="Overlake" title="alerts" />
				<sample-large data-now={isNow() ? `` : undefined}>
					{isNow() ? (
						<ToggleSwitch header="Three times the size" defaultChecked />
					) : (
						<InkSwitch
							look={asked.look as SwitchName}
							header="Three times the size"
							speed={speed()}
							scale={3}
							defaultOn
							shows
						/>
					)}
				</sample-large>
				<sample-rows>{SETTINGS.map(turner)}</sample-rows>
			</>
		),
		spin: () => (
			<>
				<PageHeader application="Post" title="letters" />
				<sample-large>{loader(176)}</sample-large>
				{isNow() ? null : (
					<sample-sizes>
						{[20, 32, 48, 72].map((width) => (
							<span key={width}>{loader(width)}</span>
						))}
					</sample-sizes>
				)}
				{letters(2)}
				{button()}
			</>
		),
		again: () => (
			<>
				<PageHeader application="Post" title="letters" />
				<sample-large>{loader(isNow() ? undefined : 176)}</sample-large>
				{isNow() ? null : (
					<sample-line>
						<InkLoader
							look="again"
							wanted={isWanted()}
							speed={speed()}
							dials={dials()}
							width={40}
							onLeft={(seconds) => {
								setLeft(Math.ceil(seconds))
							}}
						/>
						<strong>{isWanted() ? `No connection` : `Connected`}</strong>
						<small>
							{isWanted()
								? getLeft() === 0
									? `trying again`
									: `next try in ${getLeft()} s`
								: `2 new letters`}
						</small>
					</sample-line>
				)}
				{letters(2)}
				{button()}
			</>
		),
		flat: () => (
			<>
				<PageHeader application="Post" title="letters" />
				<sample-top>{loader()}</sample-top>
				<sample-columns>
					<div>
						{letters(4)}
						{button()}
					</div>
					<div>
						<sample-large>{loader()}</sample-large>
						<sample-small>{loader()}</sample-small>
					</div>
				</sample-columns>
			</>
		),
	}
	return (
		<sample-page class={css.class} data-view={asked.view}>
			<NoiseGrain />
			{(views[asked.look] ?? views[asked.view] ?? views[`switch`]!)()}
		</sample-page>
	)
}
