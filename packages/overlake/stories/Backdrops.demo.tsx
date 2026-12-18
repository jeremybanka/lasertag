import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import type { DitherOptions } from "../src/dither.ts"
import { DataTable } from "../src/DataTable.tsx"
import { DitherBackdrop } from "../src/DitherBackdrop.tsx"
import { FrostedPane } from "../src/FrostedPane.tsx"
import type { GrainOptions } from "../src/grain.ts"
import { grainHalves } from "../src/grain.ts"
import { ListRow } from "../src/ListRow.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { NoiseGrain } from "../src/NoiseGrain.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PanoramaItem } from "../src/PanoramaItem.tsx"
import { PanoramaView } from "../src/PanoramaView.tsx"
import type { Daypart, SkyCondition } from "../src/sky.ts"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import { SkyBackdrop } from "../src/SkyBackdrop.tsx"
import { SkyWindow } from "../src/SkyWindow.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { StartTile } from "../src/StartTile.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TileGrid } from "../src/TileGrid.tsx"
import { Portrait } from "./people.tsx"
import { FACES } from "./pictures.ts"

type Trial = {
	name: string
	note: string
	layers: (DitherOptions & { cell?: number; level?: 1 | 2 | 3 })[]
}

/** Each trial changes one thing from the one before it, where it can. */
const TRIALS: Trial[] = [
	{
		name: `square`,
		note: `Bayer 4, no rounding. The baseline: ordinary ordered dithering, large.`,
		layers: [{ radius: 0, melt: false }],
	},
	{
		name: `dots`,
		note: `Outward corners rounded. Cells that touch only at a point come apart.`,
		layers: [{ radius: 0.35, melt: false }],
	},
	{
		name: `melted`,
		note: `Inward corners rounded as well. Edges stay crisp; nothing is blurred.`,
		layers: [{ radius: 0.35 }],
	},
	{
		name: `round`,
		note: `The same at the largest radius, half a cell.`,
		layers: [{ radius: 0.5 }],
	},
	{
		name: `chunky`,
		note: `Cells of 40 instead of 30, fewer rows.`,
		layers: [{ cell: 40, rows: 10 }],
	},
	{
		name: `bayer 8`,
		note: `A finer order: 64 steps instead of 16, so the fade has less banding.`,
		layers: [{ matrix: `bayer8`, rows: 16 }],
	},
	{
		name: `bayer 2`,
		note: `The coarsest order: four steps, so the fade is bands of pattern.`,
		layers: [{ matrix: `bayer2`, rows: 12 }],
	},
	{
		name: `halftone`,
		note: `A clustered order: each block grows one blob from its middle.`,
		layers: [{ matrix: `cluster` }],
	},
	{
		name: `noise`,
		note: `Random thresholds from a seed. Organic, and no two stretches alike.`,
		layers: [{ matrix: `noise`, seed: 3 }],
	},
	{
		name: `slow fade`,
		note: `Falloff 0.5 and a floor: full for longer, then gone quickly.`,
		layers: [{ falloff: 0.5, floor: 2, rows: 12 }],
	},
	{
		name: `quick fade`,
		note: `Falloff 2: mostly sparse, dense only at the very bottom.`,
		layers: [{ falloff: 2, rows: 16 }],
	},
	{
		name: `swell`,
		note: `The top of the fade rises and falls across the width, like hills.`,
		layers: [{ swell: 4, swellPeriod: 32, rows: 10 }],
	},
	{
		name: `wash 1`,
		note: `The quietest of the palette's three washes. The trials above use the third.`,
		layers: [{ level: 1 }],
	},
	{
		name: `wash 2`,
		note: `The middle wash, and the default.`,
		layers: [{ level: 2 }],
	},
	{
		name: `two washes, swelling`,
		note: `A tall field in the first wash and a short one in the third, with different swells, so they cross.`,
		layers: [
			{ level: 1, swell: 3, swellPeriod: 32, rows: 14 },
			{ level: 3, swell: 3, swellPeriod: 16, rows: 7, seed: 1 },
		],
	},
]

/** Every trial side by side. Switch palettes in the toolbar to recolor them. */
export function DitherBoard(): SpaElement {
	return (
		<demo-page data-wide>
			<PageHeader application="Experiments" title="dithered backdrops" />
			<TextBlock variant="subtle">
				A field that is solid at the bottom and thins out as it climbs, in big
				cells. Its color is the page color moved toward the tile color until it
				stands a mild 1.3 to 1 from the page, the same in every palette, so each
				palette recolors it and none shouts.
			</TextBlock>
			<demo-board>
				{TRIALS.map((trial) => (
					<demo-plate key={trial.name}>
						{trial.layers.map((layer, index) => (
							<DitherBackdrop key={index} level={3} {...layer} />
						))}
						<demo-caption>
							<TextBlock variant="large">{trial.name}</TextBlock>
							<TextBlock variant="subtle">{trial.note}</TextBlock>
						</demo-caption>
					</demo-plate>
				))}
			</demo-board>
		</demo-page>
	)
}

/**
 * A panorama with no image: the backdrop pans slower than the sections.
 * Type sits over this one, so it uses the two quieter washes.
 */
export function DitherPanorama(): SpaElement {
	return (
		<demo-phone>
			<PanoramaView
				title="people"
				backdrop={[
					<DitherBackdrop
						key="far"
						level={1}
						swell={3}
						swellPeriod={32}
						rows={12}
					/>,
					<DitherBackdrop
						key="near"
						level={2}
						swell={3}
						swellPeriod={16}
						rows={6}
						seed={1}
					/>,
				]}
			>
				<PanoramaItem header="recent">
					<TileGrid>
						<StartTile
							title="Ana"
							image={FACES[`Ana Ferreira`]}
							sign="Ana Ferreira"
						/>
						<StartTile title="Kofi" sign="Kofi Mensah" />
						<StartTile title="Lin" image={FACES[`Lin Wei`]} sign="Lin Wei" />
						<StartTile title="Sana" sign="Sana Qureshi" />
					</TileGrid>
				</PanoramaItem>
				<PanoramaItem header="all">
					<ListRow
						primary="Ana Ferreira"
						secondary="Mobile"
						leading={<Portrait name="Ana Ferreira" />}
					/>
					<ListRow
						primary="Kofi Mensah"
						secondary="Work"
						leading={<Portrait name="Kofi Mensah" />}
					/>
					<ListRow
						primary="Lin Wei"
						secondary="Mobile"
						leading={<Portrait name="Lin Wei" />}
					/>
					<ListRow
						primary="Sana Qureshi"
						secondary="Front desk"
						leading={<Portrait name="Sana Qureshi" />}
					/>
				</PanoramaItem>
				<PanoramaItem header="what's new">
					<ListRow
						primary="Ana Ferreira"
						secondary="Posted 12 photos"
						leading={<Portrait name="Ana Ferreira" />}
					/>
					<ListRow
						primary="Lin Wei"
						secondary="Is at the letterpress"
						leading={<Portrait name="Lin Wei" />}
					/>
				</PanoramaItem>
			</PanoramaView>
		</demo-phone>
	)
}

/** Start with a quiet field behind the tiles. It stays put as they scroll. */
export function DitherStart(): SpaElement {
	return (
		<demo-phone>
			<DitherBackdrop rows={12} />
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
			<PageHeader application="Experiments" title="grain" />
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

/**
 * The quiet panorama with grain on every surface: the page, both fields and
 * each tile. The backdrop's three grains pan with it; the tiles' go with the
 * tiles.
 */
export function GrainPanorama(): SpaElement {
	return (
		<demo-phone>
			<PanoramaView
				title="people"
				backdrop={[
					<NoiseGrain key="ground" />,
					<DitherBackdrop
						key="far"
						level={1}
						swell={3}
						swellPeriod={32}
						rows={12}
					>
						<NoiseGrain />
					</DitherBackdrop>,
					<DitherBackdrop
						key="near"
						level={2}
						swell={3}
						swellPeriod={16}
						rows={6}
						seed={1}
					>
						<NoiseGrain />
					</DitherBackdrop>,
				]}
			>
				<PanoramaItem header="recent">
					<TileGrid>
						<StartTile
							title="Ana"
							image={FACES[`Ana Ferreira`]}
							sign="Ana Ferreira"
						/>
						<StartTile title="Kofi" sign="Kofi Mensah" />
						<StartTile title="Lin" image={FACES[`Lin Wei`]} sign="Lin Wei" />
						<StartTile title="Sana" sign="Sana Qureshi" />
					</TileGrid>
				</PanoramaItem>
				<PanoramaItem header="all">
					<ListRow
						primary="Ana Ferreira"
						secondary="Mobile"
						leading={<Portrait name="Ana Ferreira" />}
					/>
					<ListRow
						primary="Kofi Mensah"
						secondary="Work"
						leading={<Portrait name="Kofi Mensah" />}
					/>
					<ListRow
						primary="Lin Wei"
						secondary="Mobile"
						leading={<Portrait name="Lin Wei" />}
					/>
					<ListRow
						primary="Sana Qureshi"
						secondary="Front desk"
						leading={<Portrait name="Sana Qureshi" />}
					/>
				</PanoramaItem>
				<PanoramaItem header="what's new">
					<ListRow
						primary="Ana Ferreira"
						secondary="Posted 12 photos"
						leading={<Portrait name="Ana Ferreira" />}
					/>
					<ListRow
						primary="Lin Wei"
						secondary="Is at the letterpress"
						leading={<Portrait name="Lin Wei" />}
					/>
				</PanoramaItem>
			</PanoramaView>
		</demo-phone>
	)
}

/** Start with grain and no dithered field: the page and each tile, its own. */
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

/** The Start screen over the moving sky, which follows the toolbar. */
export function SkyStart(): SpaElement {
	return (
		<demo-phone>
			<SkyBackdrop />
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
				<TextBlock variant="subtle">
					Second-line text, to read against the sky.
				</TextBlock>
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
			<PageHeader application="Experiments" title="moving skies" />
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

/** A panorama over the sky, which pans slower than its sections. */
export function SkyPanorama(): SpaElement {
	return (
		<demo-phone>
			<PanoramaView title="weather" distant backdrop={<SkyBackdrop />}>
				<PanoramaItem header="today">
					<TextBlock variant="large">12°, rain until four</TextBlock>
					<TextBlock variant="subtle">
						Clearing by evening. Wind from the southwest at 14 kilometers an
						hour.
					</TextBlock>
					<TileGrid>
						<StartTile
							title="Ana"
							image={FACES[`Ana Ferreira`]}
							sign="Ana Ferreira"
						/>
						<StartTile title="Sana" sign="Sana Qureshi" />
					</TileGrid>
				</PanoramaItem>
				<PanoramaItem header="this week">
					<ListRow primary="Wednesday" secondary="Rain, 9° to 12°" />
					<ListRow primary="Thursday" secondary="Cloudy, 8° to 11°" />
					<ListRow primary="Friday" secondary="Partly cloudy, 7° to 13°" />
					<ListRow primary="Saturday" secondary="Clear, 5° to 14°" />
				</PanoramaItem>
				<PanoramaItem header="places">
					<ListRow primary="Lisbon" secondary="Partly cloudy, 19°" />
					<ListRow primary="Oslo" secondary="Snow, −3°" />
					<ListRow primary="Cairo" secondary="Clear, 31°" />
				</PanoramaItem>
			</PanoramaView>
		</demo-phone>
	)
}

type FrostTrack = {
	title: string
	artist: string
	album: string
	length: string
	plays: number
}

const FROST_TRACKS: FrostTrack[] = (
	[
		[`Northern Lights`, `Halden`, `Low Weather`, `4:12`, 18204],
		[`Glasshouse`, `Mira Okafor`, `Conservatory`, `3:48`, 9133],
		[`Slow Front`, `Halden`, `Low Weather`, `5:31`, 22710],
		[`Paper Moon`, `The Wire Choir`, `Telegraph`, `2:57`, 4402],
		[`Sodium`, `Mira Okafor`, `Conservatory`, `4:05`, 12990],
		[`Cirrus`, `Tessellate`, `Upper Air`, `6:20`, 31875],
		[`Dew Point`, `Tessellate`, `Upper Air`, `3:33`, 15008],
		[`Rain Glass`, `The Wire Choir`, `Telegraph`, `4:44`, 7781],
	] as const
).map(([title, artist, album, length, plays]) => ({
	title,
	artist,
	album,
	length,
	plays,
}))

/**
 * Dense content on a desktop, over the sky: each block sits on frosted
 * glass that is solid under it and dithers away past its edges.
 */
export function FrostedDesk(): SpaElement {
	return (
		<demo-desk>
			<PageHeader application="Music" title="library" />
			<demo-desk-columns>
				<FrostedPane>
					<demo-stack>
						<TextBlock variant="large">Upper Air</TextBlock>
						<TextBlock variant="subtle">
							Tessellate, eleven tracks, recorded over one winter in a weather
							station on the coast.
						</TextBlock>
						<TextBlock>
							Each piece starts from the station's own readings: pressure as the
							drone, wind as the pulse, and the dew point deciding when the
							melody gives way. Played back at the hour it was recorded, the
							album follows the sky outside your window.
						</TextBlock>
					</demo-stack>
				</FrostedPane>
				<FrostedPane seed={1}>
					<DataTable
						label="Tracks"
						name="frosted-tracks"
						rowKey={(track: FrostTrack) => track.title}
						rows={FROST_TRACKS}
						columns={[
							{ key: `title`, header: `title`, text: (track) => track.title },
							{
								key: `artist`,
								header: `artist`,
								text: (track) => track.artist,
							},
							{ key: `album`, header: `album`, text: (track) => track.album },
							{
								key: `length`,
								header: `length`,
								text: (track) => track.length,
								align: `end`,
							},
							{
								key: `plays`,
								header: `plays`,
								text: (track) => track.plays.toLocaleString(`en-US`),
								sortBy: (track) => track.plays,
								align: `end`,
							},
						]}
					/>
				</FrostedPane>
			</demo-desk-columns>
		</demo-desk>
	)
}

/**
 * The sky as a mask: the page is plain, and the weather shows only through
 * the surfaces of one color, `--bg-sky`, as one sky running on
 * from one surface to the next. The story asks Storybook's page sky for
 * this with its `sky` parameter.
 */
export function SkyMasked(): SpaElement {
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
