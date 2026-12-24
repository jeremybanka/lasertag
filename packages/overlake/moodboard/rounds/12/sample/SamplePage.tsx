import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { LoadingText } from "../../../../src/LoadingText.tsx"
import { NoiseGrain } from "../../../../src/NoiseGrain.tsx"
import { PageHeader } from "../../../../src/PageHeader.tsx"
import { ProgressBar } from "../../../../src/ProgressBar.tsx"
import { ToggleSwitch } from "../../../../src/ToggleSwitch.tsx"
import { InkLoader } from "./InkLoader.tsx"
import { InkSwitch } from "./InkSwitch.tsx"
import type { LOADERS } from "./loaders.ts"
import css from "./SamplePage.module.css"
import { ShareRow } from "./ShareRow.tsx"
import { SignLoader } from "./SignLoader.tsx"
import type { SwitchName } from "./switches.ts"
import { toldAtom } from "./told.ts"

const own = window.frameElement as HTMLElement | null
/** What the card is about, as its frame says. */
const asked = {
	view: own?.dataset[`view`] ?? `switch`,
	look: own?.dataset[`look`] ?? `pour`,
	bar: own?.dataset[`bar`] ?? `stream`,
	square: own?.dataset[`square`] ?? `ripple`,
}
const SIGNS = [`breathe`, `wander`]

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

/** A phone's page with the thing in question on it, large and then in use. */
export function SamplePage(): SpaElement {
	const getTold = useGetter(toldAtom)
	const isNow = (): boolean => getTold().isNow
	const speed = (): number => (getTold().dial || 100) / 100
	const cell = (): number => getTold().dial || 4

	const turner = (row: Row, size: number) =>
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
				cell={size}
				{...(row.on ? { defaultOn: true } : {})}
				{...(row.disabled ? { disabled: true } : {})}
			/>
		)
	const bar = () =>
		isNow() ? (
			<ProgressBar label="loading" />
		) : (
			<InkLoader look={asked.bar as keyof typeof LOADERS} speed={speed()} />
		)
	const square = (width: number) =>
		SIGNS.includes(asked.square) ? (
			<SignLoader
				look={asked.square as `breathe`}
				speed={speed()}
				width={width}
			/>
		) : (
			<InkLoader
				look={asked.square as keyof typeof LOADERS}
				speed={speed()}
				width={width}
			/>
		)
	const letters = (count: number) => (
		<ul>
			{LETTERS.slice(0, count).map(([from, about]) => (
				<li key={about}>
					<strong>
						<LoadingText loading look="bars">
							{from}
						</LoadingText>
					</strong>
					<small>
						<LoadingText loading look="bars">
							{about}
						</LoadingText>
					</small>
				</li>
			))}
		</ul>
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
							cell={cell()}
							scale={asked.look === `words` ? 2.6 : 3}
							defaultOn
							shows
						/>
					)}
				</sample-large>
				<sample-rows>{SETTINGS.map((row) => turner(row, cell()))}</sample-rows>
			</>
		),
		bar: () => (
			<>
				<sample-top>{bar()}</sample-top>
				<PageHeader application="Post" title="letters" />
				{letters(4)}
				<sample-large>{bar()}</sample-large>
			</>
		),
		square: () => (
			<>
				<PageHeader application="Post" title="letters" />
				{isNow() ? (
					<sample-large>{bar()}</sample-large>
				) : (
					<>
						<sample-large>
							{square(asked.square === `word` ? 252 : 154)}
						</sample-large>
						<sample-sizes>
							{(asked.square === `word` ? [84, 126] : [22, 33, 55]).map(
								(width) => (
									<span key={width}>{square(width)}</span>
								),
							)}
						</sample-sizes>
					</>
				)}
				{letters(2)}
			</>
		),
		share: () => (
			<>
				<PageHeader application="Overlake" title="downloads" />
				<sample-large>
					{isNow() ? (
						<ProgressBar label="Maps of the coast" value={62} captioned />
					) : (
						<ShareRow header="Maps of the coast" speed={speed()} />
					)}
				</sample-large>
				{letters(3)}
			</>
		),
		family: () => (
			<>
				<sample-top>{bar()}</sample-top>
				<PageHeader application="Overlake" title="alerts" />
				<sample-rows>
					{SETTINGS.slice(0, 3).map((row) => turner(row, 4))}
				</sample-rows>
				<sample-large>{isNow() ? bar() : square(88)}</sample-large>
				{letters(1)}
			</>
		),
	}
	return (
		<sample-page class={css.class}>
			<NoiseGrain />
			{(views[asked.view] ?? views[`switch`]!)()}
		</sample-page>
	)
}
