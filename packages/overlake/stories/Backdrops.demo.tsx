import type { SpaElement } from "@atom.io/spa"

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
	/** Leave the dithered field out, to see grain by itself. */
	plain?: boolean
	/** Grain on the page. */
	ground?: Grain
	/** Grain in each dithered field. */
	field?: Grain
	/** A second, shorter field over the first. */
	fields?: 2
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
		name: `field`,
		note: `The dithered field has grain, cut to its shape. The page and tiles are flat.`,
		field: {},
	},
	{
		name: `ground`,
		note: `The page has grain, and keeps its own color on average.`,
		ground: {},
	},
	{
		name: `tiles`,
		note: `Each tile has its own grain: the two do not continue into each other.`,
		tiles: true,
	},
	{
		name: `ground and field`,
		note: `Two surfaces, two grains.`,
		ground: {},
		field: {},
	},
	{
		name: `everything, each its own`,
		note: `Ground, field and both tiles: four surfaces, four grains.`,
		ground: {},
		field: {},
		tiles: true,
	},
	{
		name: `two fields`,
		note: `A second field over the first. Each keeps its own grain where they cross.`,
		ground: {},
		field: {},
		fields: 2,
		tiles: true,
	},
	{
		name: `coarse, to show it`,
		note: `Mottle instead of grain (frequency 0.08), so each surface's own pattern can be seen.`,
		ground: {},
		field: {},
		fields: 2,
		tiles: true,
		image: { frequency: 0.08, octaves: 2 },
	},
	{
		name: `grey grain`,
		note: `Everything again, with the color taken out of the speckle.`,
		ground: {},
		field: {},
		tiles: true,
		image: { mono: true },
	},
	{
		name: `grain alone`,
		note: `No dithered field: the page and the tiles, each with its own.`,
		plain: true,
		ground: {},
		tiles: true,
	},
	{
		name: `grain alone, stronger`,
		note: `The same with every grain at twice its strength.`,
		plain: true,
		ground: {},
		tiles: true,
		strength: 2,
	},
	{
		name: `one sheet, for contrast`,
		note: `Not this: a single grain over the whole plate, as the devtools lay it over a window.`,
		sheet: {},
	},
]

/** Grain on each surface that can have it, alone and together. */
export function GrainBoard(): SpaElement {
	return (
		<demo-page data-wide>
			<PageHeader application="Experiments" title="grain" />
			<TextBlock variant="subtle">
				The fine noise from atom.io.fyi and the atom.io devtools. Here it
				belongs to surfaces, not to the screen: the page, a dithered field and
				each tile have grain of their own.
			</TextBlock>
			<demo-board>
				{GRAIN_TRIALS.map((trial) => (
					<demo-plate
						key={trial.name}
						data-grain={trial.tiles ? undefined : `off`}
						style={{
							...(trial.image ? grainHalves(trial.image) : undefined),
							"--grain-strength": trial.strength || undefined,
						}}
					>
						{trial.ground ? <NoiseGrain {...trial.ground} /> : null}
						{trial.plain ? null : (
							<DitherBackdrop level={trial.fields ? 1 : 3} rows={14}>
								{trial.field ? <NoiseGrain {...trial.field} /> : null}
							</DitherBackdrop>
						)}
						{trial.fields ? (
							<DitherBackdrop level={3} rows={7} falloff={1.5}>
								{trial.field ? <NoiseGrain {...trial.field} /> : null}
							</DitherBackdrop>
						) : null}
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

/** Each condition at the toolbar's part of the day, side by side. */
export function SkyBoard(): SpaElement {
	const named = document.documentElement.dataset[`palette`] ?? ``
	const daypart: Daypart =
		DAYPARTS.find((part) => named.endsWith(`-${part}`)) ?? `night`
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Experiments" title="moving skies" />
			<TextBlock variant="subtle">
				Each weather at the toolbar's time of day, drawn by one shader in the
				palette's own page and wash colors, never stronger than the third wash,
				so text over it keeps its contrast.
			</TextBlock>
			<demo-board>
				{SKY_CONDITIONS.map((condition) => (
					<demo-plate
						key={condition}
						data-palette={skyPalette(condition, daypart)}
						style={{ background: `var(--bg-color)`, color: `var(--fg-color)` }}
					>
						<SkyBackdrop />
						<demo-caption>
							<TextBlock variant="large">{condition}</TextBlock>
							<TextBlock variant="subtle">{SKY_NOTES[condition]}</TextBlock>
						</demo-caption>
					</demo-plate>
				))}
			</demo-board>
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
	return (
		<demo-window>
			<StartTile title={props.title} size={props.size ?? `medium`}>
				<SkyBackdrop condition={props.condition} />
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
			<PageHeader application="Weather" title="windows" />
			<demo-mask-grid>
				<demo-window-pane data-sky="" data-span="wide">
					<TextBlock variant="large">12°, rain until four</TextBlock>
					<TextBlock variant="subtle">
						Clearing by evening. Wind from the southwest at 14 kilometers an
						hour.
					</TextBlock>
				</demo-window-pane>
				<demo-window-pane data-sky="">
					<TextBlock variant="group-header">this week</TextBlock>
					<ListRow primary="Wednesday" secondary="Rain, 9° to 12°" />
					<ListRow primary="Thursday" secondary="Cloudy, 8° to 11°" />
					<ListRow primary="Friday" secondary="Partly cloudy, 7° to 13°" />
				</demo-window-pane>
				<demo-plain-pane>
					<TextBlock variant="group-header">on the page</TextBlock>
					<TextBlock>
						This block sits on the page itself, which stays plain: the sky is
						behind only the surfaces that ask for it.
					</TextBlock>
				</demo-plain-pane>
				<demo-window-pane data-sky="">
					<TextBlock variant="group-header">places</TextBlock>
					<ListRow primary="Lisbon" secondary="Partly cloudy, 19°" />
					<ListRow primary="Oslo" secondary="Snow, −3°" />
				</demo-window-pane>
			</demo-mask-grid>
		</demo-desk>
	)
}
