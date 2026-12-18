import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import type { GrainOptions } from "../src/grain.ts"
import { grainHalves } from "../src/grain.ts"
import { ListRow } from "../src/ListRow.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { NoiseGrain } from "../src/NoiseGrain.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import type { Daypart, SkyCondition } from "../src/sky.ts"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import { SkyWindow } from "../src/SkyWindow.tsx"
import { StartTile } from "../src/StartTile.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TileGrid } from "../src/TileGrid.tsx"

type Grain = GrainOptions & { strength?: number }

type GrainTrial = {
	name: string
	note: string
	/** Grain on the page. */
	ground?: Grain
	/** Grain in each tile. */
	tiles?: boolean
	/** Every grain on the plate, this many times as strong. */
	strength?: number
	/** A different grain for everything on the plate. */
	image?: GrainOptions
	/** One sheet of grain over the whole plate, as the devtools lay it. */
	sheet?: Grain
}

const GRAIN_TRIALS: GrainTrial[] = [
	{
		name: `no grain`,
		note: `For comparison.`,
	},
	{
		name: `page`,
		note: `The page has grain, and keeps its own color on average. The tiles are clean.`,
		ground: {},
	},
	{
		name: `tiles`,
		note: `Each tile has its own grain: the two do not continue into each other. The page is flat.`,
		tiles: true,
	},
	{
		name: `page and tiles`,
		note: `The settled look: every ground has grain of its own.`,
		ground: {},
		tiles: true,
	},
	{
		name: `stronger`,
		note: `The same with every grain at twice its strength.`,
		ground: {},
		tiles: true,
		strength: 2,
	},
	{
		name: `grey grain`,
		note: `The same, with the color taken out of the speckle.`,
		ground: {},
		tiles: true,
		image: { mono: true },
	},
	{
		name: `coarse, to show it`,
		note: `Mottle instead of grain (frequency 0.08), so each surface's own pattern can be seen.`,
		ground: {},
		tiles: true,
		image: { frequency: 0.08, octaves: 2 },
	},
	{
		name: `one sheet, for contrast`,
		note: `Not this: a single grain over the whole plate, tiles and all, as the devtools lay it over a window.`,
		sheet: {},
	},
]

/** Grain on each surface that can have it, alone and together. */
export function GrainBoard(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Metro for the web" title="grain" />
			<TextBlock variant="subtle">
				The fine noise from atom.io.fyi and the atom.io devtools. Here it
				belongs to surfaces, not to the screen: the page and each tile have
				grain of their own, and nothing else is textured.
			</TextBlock>
			<demo-board>
				{GRAIN_TRIALS.map((trial) => (
					<demo-plate
						key={trial.name}
						data-ground=""
						data-grain={trial.tiles ? undefined : `off`}
						style={{
							...(trial.image ? grainHalves(trial.image) : undefined),
							"--grain-strength": trial.strength || undefined,
						}}
					>
						{trial.ground ? <NoiseGrain {...trial.ground} /> : null}
						<demo-caption>
							<TextBlock variant="large">{trial.name}</TextBlock>
							<TextBlock variant="subtle">{trial.note}</TextBlock>
							<TileGrid>
								<StartTile title="People">
									<MetroIcon name="people" />
								</StartTile>
								<StartTile title="Mail">
									<MetroIcon name="mail" />
								</StartTile>
							</TileGrid>
						</demo-caption>
						{trial.sheet ? <NoiseGrain {...trial.sheet} /> : null}
					</demo-plate>
				))}
			</demo-board>
		</demo-page>
	)
}

/** Start with grain: the page and each tile, its own. */
export function GrainStart(): SpaElement {
	return (
		<demo-phone>
			<NoiseGrain />
			<demo-screen data-start="" data-over="">
				<TileGrid>
					<StartTile title="People" count={3}>
						<MetroIcon name="people" />
					</StartTile>
					<StartTile title="Mail">
						<MetroIcon name="mail" />
					</StartTile>
					<StartTile size="wide" title="Calendar">
						31
					</StartTile>
					<StartTile title="Camera">
						<MetroIcon name="camera" />
					</StartTile>
					<StartTile title="Music">
						<MetroIcon name="play" />
					</StartTile>
				</TileGrid>
			</demo-screen>
		</demo-phone>
	)
}

const SKY_NOTES = {
	clear: `A glow where the sun is; stars by night, a few at dusk.`,
	"partly-cloudy": `Cumulus that frays into wisps at its edges, lit on the side that faces the sun, under high cirrus and, by night, stars.`,
	cloudy: `Billowing cloud over most of the sky, its undersides in shade, and stars by night where it parts.`,
	rain: `Rain falling gently beyond the glass, and water on it: beads gather and dry, and heavy drops run down in starts and stops, wiping a path.`,
	snow: `Overcast, and flakes falling and swaying in three layers.`,
} as const

/** Which part of the day a palette is of: the toolbar's, as the root has it. */
function daypartOf(palette: string | undefined): Daypart {
	return DAYPARTS.find((part) => palette?.endsWith(`-${part}`)) ?? `night`
}

/**
 * Tells `apply` the root's part of the day, now and whenever it changes: a
 * story stays mounted while the toolbar changes the sky.
 */
function followDaypart(apply: (daypart: Daypart) => void): void {
	let watching: MutationObserver | null = null
	onMount(() => {
		const root = document.documentElement
		const tell = () => {
			apply(daypartOf(root.dataset[`palette`]))
		}
		watching = new MutationObserver(tell)
		watching.observe(root, { attributeFilter: [`data-palette`] })
		tell()
	})
	onCleanup(() => {
		watching?.disconnect()
	})
}

/**
 * Each condition at the toolbar's part of the day, side by side: one window
 * for each, with what it shows written under it on the page.
 */
export function SkyBoard(): SpaElement {
	const windows = new Map<SkyCondition, HTMLElement>()
	followDaypart((daypart) => {
		for (const [condition, element] of windows) {
			element.dataset[`palette`] = skyPalette(condition, daypart)
		}
	})
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Metro for the web" title="weather" />
			<TextBlock variant="subtle">
				Each weather at the toolbar's time of day, as a window shows it: one
				shader, in each palette's own colors, seen through a plain opening. The
				glass has the grain. Nothing is written on these, so each is the weather
				as it is; a window with text on it holds the sky to where that reads.
			</TextBlock>
			<demo-skies>
				{SKY_CONDITIONS.map((condition) => (
					<demo-sky key={condition}>
						<demo-opening
							data-palette={skyPalette(
								condition,
								daypartOf(document.documentElement.dataset[`palette`]),
							)}
							ref={(element: HTMLElement | null) => {
								if (element) windows.set(condition, element)
							}}
						>
							<SkyWindow depth="deep" />
						</demo-opening>
						<h3>{condition}</h3>
						<TextBlock variant="subtle">{SKY_NOTES[condition]}</TextBlock>
					</demo-sky>
				))}
			</demo-skies>
		</demo-page>
	)
}

/**
 * A tile that is a window onto the sky: the tile takes the page color and
 * its text the ink, and the ink is checked against the strongest wash, so
 * it reads over anything the sky draws.
 */
function WeatherTile(props: {
	title: string
	temperature: string
	size?: `medium` | `wide`
	condition?: SkyCondition
}): SpaElement {
	let scope: HTMLElement | null = null
	const { condition } = props
	// Another place's weather is another palette: the tile is its own scope.
	if (condition) {
		followDaypart((daypart) => {
			if (scope) scope.dataset[`palette`] = skyPalette(condition, daypart)
		})
	}
	return (
		<demo-window
			ref={(element: HTMLElement | null) => {
				scope = element
			}}
		>
			<StartTile title={props.title} size={props.size ?? `medium`}>
				<demo-temperature>{props.temperature}</demo-temperature>
			</StartTile>
		</demo-window>
	)
}

/** The sky in tiles: the page's own weather, and two others beside it. */
export function SkyTiles(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen data-start="">
				<TileGrid>
					<WeatherTile size="wide" title="Here" temperature="12°" />
					<WeatherTile
						title="Lisbon"
						temperature="19°"
						condition="partly-cloudy"
					/>
					<WeatherTile title="Oslo" temperature="−3°" condition="snow" />
					<StartTile title="People" count={3}>
						<MetroIcon name="people" />
					</StartTile>
					<StartTile title="Mail">
						<MetroIcon name="mail" />
					</StartTile>
					<WeatherTile title="Seattle" temperature="9°" condition="rain" />
					<WeatherTile title="Cairo" temperature="31°" condition="clear" />
				</TileGrid>
			</demo-screen>
		</demo-phone>
	)
}

/**
 * Panes that are windows on a plain page: the weather shows only through
 * them, as one sky running on from one to the next.
 */
export function SkyPanes(): SpaElement {
	return (
		<demo-desk>
			<PageGround />
			<PageHeader application="Weather" title="windows" />
			<demo-mask-grid>
				<demo-window-pane data-span="wide">
					<SkyWindow />
					<TextBlock variant="title-1">12°</TextBlock>
					<TextBlock variant="large">Rain until four</TextBlock>
					<TextBlock variant="subtle">
						Clearing by evening. Wind from the southwest at 14 kilometers an
						hour.
					</TextBlock>
				</demo-window-pane>
				<demo-window-pane>
					<SkyWindow />
					<h3>this week</h3>
					<ListRow primary="Wednesday" secondary="Rain, 9° to 12°" />
					<ListRow primary="Thursday" secondary="Cloudy, 8° to 11°" />
					<ListRow primary="Friday" secondary="Partly cloudy, 7° to 13°" />
				</demo-window-pane>
				<demo-window-pane>
					<SkyWindow />
					<h3>places</h3>
					<ListRow primary="Lisbon" secondary="Partly cloudy, 19°" />
					<ListRow primary="Oslo" secondary="Snow, −3°" />
					<ListRow primary="Cairo" secondary="Clear, 31°" />
				</demo-window-pane>
				<demo-plain-pane>
					<h3>on the page</h3>
					<TextBlock>
						This block sits on the page itself, which stays plain: the sky is
						behind only the surfaces that are windows, and the grain is on every
						one of them and on the page.
					</TextBlock>
				</demo-plain-pane>
			</demo-mask-grid>
		</demo-desk>
	)
}
