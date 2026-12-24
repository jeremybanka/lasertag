import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { LoadingText } from "../../../../src/LoadingText.tsx"
import { NoiseGrain } from "../../../../src/NoiseGrain.tsx"
import { PageHeader } from "../../../../src/PageHeader.tsx"
import { ProgressBar } from "../../../../src/ProgressBar.tsx"
import { ToggleSwitch } from "../../../../src/ToggleSwitch.tsx"
import { InkLoader } from "./InkLoader.tsx"
import { InkSwitch } from "./InkSwitch.tsx"
import type { Dials, FlatName, SpinName } from "./loaders.ts"
import { backoff } from "./loaders.ts"
import css from "./SamplePage.module.css"
import type { SwitchName } from "./switches.ts"
import { leftAtom, toldAtom } from "./told.ts"

const own = window.frameElement as HTMLElement | null
/** What the card is about, as its frame says. */
const asked = {
	view: own?.dataset[`view`] ?? `switch`,
	look: own?.dataset[`look`] ?? `tip`,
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

/** A page with the thing in question on it, large and then in use. */
export function SamplePage(): SpaElement {
	const getTold = useGetter(toldAtom)
	const isNow = (): boolean => getTold().isNow
	const speed = (): number => getTold().dials.speed / 100
	const dials = (): Dials => {
		const { stroke, ink, finer } = getTold().dials
		return { stroke: stroke / 100, ink: ink / 100, finer }
	}
	const getLeft = useGetter(leftAtom)
	const setLeft = useSetter(leftAtom)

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
			<ProgressBar label="loading" />
		) : (
			<InkLoader
				look={asked.look as FlatName | SpinName}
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
			</>
		),
		again: () => (
			<>
				<PageHeader application="Post" title="letters" />
				{isNow() ? (
					<sample-large>{loader()}</sample-large>
				) : (
					<>
						<sample-large>{loader(176)}</sample-large>
						<sample-line>
							<InkLoader
								look="again"
								speed={speed()}
								dials={dials()}
								width={40}
								onSeconds={(seconds) => {
									setLeft(Math.ceil(backoff(seconds).left))
								}}
							/>
							<strong>No connection</strong>
							<small>
								{getLeft() === 0
									? `trying again`
									: `next try in ${getLeft()} s`}
							</small>
						</sample-line>
					</>
				)}
				{letters(2)}
			</>
		),
		flat: () => (
			<>
				<sample-top>{loader()}</sample-top>
				<PageHeader application="Post" title="letters" />
				<sample-columns>
					<div>{letters(4)}</div>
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
