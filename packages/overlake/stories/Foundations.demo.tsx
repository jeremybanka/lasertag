import type { SpaElement } from "@atom.io/spa"

import { COLORCLOCK } from "../src/colorclock.ts"
import type { IconName } from "../src/icons.ts"
import { ICON_PATHS } from "../src/icons.ts"
import { IconButton } from "../src/IconButton.tsx"
import { LinkButton } from "../src/LinkButton.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { DAYPARTS, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import { StartTile } from "../src/StartTile.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TileGrid } from "../src/TileGrid.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"
import { PageGround } from "../src/PageGround.tsx"

const DARKNESS = [`10`, `20`, `30`, `40`, `60`, `80`, `k`]
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700]

/** The eight sizes of the scale, largest first, as `metrics.css` has them. */
const SCALE: {
	token: string
	units: string
	plain: number
	strong: number
	word: string
	/** The word set strong beside it, where `strong` would not fit a phone. */
	beside?: string
	use: string
}[] = [
	{
		token: `huge`,
		units: `186.667`,
		plain: 100,
		strong: 185,
		word: `Aa`,
		beside: `Aa`,
		use: `a panorama's title`,
	},
	{
		token: `extra-extra-large`,
		units: `72`,
		plain: 200,
		strong: 300,
		word: `title one`,
		use: `page titles, pivot headers, a panorama's sections`,
	},
	{
		token: `extra-large`,
		units: `42.667`,
		plain: 305,
		strong: 365,
		word: `extra large`,
		use: `the first line of a list row, a live tile's title`,
	},
	{
		token: `large`,
		units: `32`,
		plain: 335,
		strong: 435,
		word: `large`,
		use: `title two, group headings, a switch's value`,
	},
	{
		token: `medium-large`,
		units: `25.333`,
		plain: 365,
		strong: 525,
		word: `medium large`,
		use: `buttons, choices, fields, menu items`,
	},
	{
		token: `medium`,
		units: `22.667`,
		plain: 380,
		strong: 560,
		word: `medium`,
		use: `title three, which is set strong`,
	},
	{
		token: `normal`,
		units: `20`,
		plain: 400,
		strong: 605,
		word: `normal`,
		use: `text, a row's second line, a tile's name`,
	},
	{
		token: `small`,
		units: `18.667`,
		plain: 440,
		strong: 645,
		word: `small`,
		use: `the fine print`,
	},
]

/** Sizes that components set for themselves, between the steps of the scale. */
const BETWEEN: { units: number; weight: number; word: string; use: string }[] =
	[
		{
			units: 48,
			weight: 280,
			word: `a b c`,
			use: `the letter in a group header and in the jump list`,
		},
		{
			units: 14,
			weight: 440,
			word: `skip forward`,
			use: `the label under an application bar button`,
		},
	]

/**
 * The type scale as it is: every size with its weight and its strong weight,
 * then the named styles in the order of their size, then the two sizes the
 * components use that are not on the scale.
 */
export function TypeRamp(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Metro for the web" title="typography" />
			<TextBlock variant="subtle">
				Eight sizes, in units: a unit is a twentieth of a rem, 0.8 of a pixel at
				the usual sixteen. Weight follows size, so that every size is drawn with
				the same stroke; strong is that stroke and half again. Each line is set
				plain, then strong.
			</TextBlock>
			<demo-specimen>
				{SCALE.map((step) => (
					<demo-step key={step.token}>
						<demo-type
							style={{
								"font-size": `var(--font-size-${step.token})`,
								"font-weight": `var(--font-weight-${step.token})`,
							}}
						>
							{step.word}
							{` `}
							<b style={{ "font-weight": `var(--font-strong-${step.token})` }}>
								{step.beside ?? `strong`}
							</b>
						</demo-type>
						<small>
							{step.token}, {step.units} units. Weight {step.plain}, strong{` `}
							{step.strong}. For {step.use}.
						</small>
					</demo-step>
				))}
			</demo-specimen>
			<TextBlock variant="group-header">the named styles</TextBlock>
			<TextBlock variant="subtle">
				What `TextBlock` offers, largest first. Title two and large are one
				style; group header is that style in the quiet color.
			</TextBlock>
			<demo-specimen>
				<demo-step>
					<TextBlock variant="title-1">title one</TextBlock>
					<small>title-1: extra-extra-large</small>
				</demo-step>
				<demo-step>
					<TextBlock variant="extra-large">extra large</TextBlock>
					<small>extra-large</small>
				</demo-step>
				<demo-step>
					<TextBlock variant="title-2">title two, and large</TextBlock>
					<small>title-2, large: large</small>
				</demo-step>
				<demo-step>
					<TextBlock variant="group-header">group header</TextBlock>
					<small>group-header: large, quiet</small>
				</demo-step>
				<demo-step>
					<TextBlock variant="title-3">title three</TextBlock>
					<small>title-3: medium, strong, so that it leads the text</small>
				</demo-step>
				<demo-step>
					<TextBlock>
						Normal. Content, not chrome: the type is the interface.
					</TextBlock>
					<small>normal</small>
				</demo-step>
				<demo-step>
					<TextBlock variant="subtle">Subtle, for the second line.</TextBlock>
					<small>subtle: normal, quiet</small>
				</demo-step>
				<demo-step>
					<TextBlock variant="accent">
						Accent, for the one thing that is new.
					</TextBlock>
					<small>accent: normal, strong, in the accent color</small>
				</demo-step>
				<demo-step>
					<TextBlock variant="small">Small, for the fine print.</TextBlock>
					<small>small: small, quiet</small>
				</demo-step>
			</demo-specimen>
			<TextBlock variant="group-header">between the steps</TextBlock>
			<TextBlock variant="subtle">
				Two sizes that components set for themselves, each at the weight its
				size calls for.
			</TextBlock>
			<demo-specimen>
				{BETWEEN.map((step) => (
					<demo-step key={step.units}>
						<demo-type
							style={{
								"font-size": `calc(${step.units} * var(--rpx))`,
								"font-weight": step.weight,
							}}
						>
							{step.word}
						</demo-type>
						<small>
							{step.units} units, weight {step.weight}. For {step.use}.
						</small>
					</demo-step>
				))}
			</demo-specimen>
		</demo-page>
	)
}

/**
 * The typeface by itself: its weight axis, the weights the scale lands on,
 * its italic, its capitals and its figures.
 */
export function SegnaviaWeights(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Metro for the web" title="segnavia" />
			<TextBlock variant="subtle">
				One file with a weight axis from 100 to 700, and an italic with the
				same. The scale never uses a named weight for its own sake: it takes
				whatever weight gives each size the stroke of the text.
			</TextBlock>
			<demo-specimen>
				{WEIGHTS.map((weight) => (
					<demo-step key={weight}>
						<demo-type
							style={{
								"font-size": `var(--font-size-large)`,
								"font-weight": weight,
							}}
						>
							Pack my box with five dozen liquor jugs
						</demo-type>
						<small>{weight}</small>
					</demo-step>
				))}
			</demo-specimen>
			<TextBlock variant="group-header">one stroke at every size</TextBlock>
			<demo-specimen>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-huge)`,
							"font-weight": `var(--font-weight-huge)`,
							"line-height": 0.9,
						}}
					>
						Aa
					</demo-type>
					<small>huge at 100, the lightest there is</small>
				</demo-step>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-extra-extra-large)`,
							"font-weight": `var(--font-weight-extra-extra-large)`,
						}}
					>
						Overlake
					</demo-type>
					<small>title one at 200</small>
				</demo-step>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-extra-large)`,
							"font-weight": `var(--font-weight-extra-large)`,
						}}
					>
						Quiet hours
					</demo-type>
					<small>extra large at 305</small>
				</demo-step>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-normal)`,
							"font-weight": `var(--font-weight-normal)`,
						}}
					>
						The sky is the one picture, and everything else is type on it.
					</demo-type>
					<small>text at 400</small>
				</demo-step>
			</demo-specimen>
			<TextBlock variant="group-header">italic</TextBlock>
			<demo-specimen>
				{[200, 400, 600].map((weight) => (
					<demo-step key={weight}>
						<demo-type
							style={{
								"font-size": `var(--font-size-large)`,
								"font-weight": weight,
								"font-style": `italic`,
							}}
						>
							Pack my box with five dozen liquor jugs
						</demo-type>
						<small>italic, {weight}</small>
					</demo-step>
				))}
			</demo-specimen>
			<TextBlock variant="group-header">capitals and figures</TextBlock>
			<demo-specimen>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-normal)`,
							"font-weight": `var(--font-strong-normal)`,
						}}
					>
						METRO FOR THE WEB
					</demo-type>
					<small>
						A run of capitals, which the typeface spaces and redraws itself.
						Nothing here is letter-spaced.
					</small>
				</demo-step>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-normal)`,
							"font-weight": `var(--font-strong-normal)`,
							"font-feature-settings": `"liga" 0`,
						}}
					>
						METRO FOR THE WEB
					</demo-type>
					<small>The same run with that feature switched off.</small>
				</demo-step>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-extra-extra-large)`,
							"font-weight": `var(--font-weight-figure)`,
						}}
					>
						0123456789
					</demo-type>
					<small>
						Figures at 500, the weight of a number that stands as an icon
					</small>
				</demo-step>
				<demo-step>
					<demo-type
						style={{
							"font-size": `var(--font-size-large)`,
							"font-weight": `var(--font-weight-large)`,
							"font-variant-numeric": `tabular-nums`,
						}}
					>
						1:30 5:30 9:41 11:15
					</demo-type>
					<small>Times, in figures of one width</small>
				</demo-step>
			</demo-specimen>
		</demo-page>
	)
}

export function Colorclock(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Sound and vision" title="colorclock" />
			<TextBlock variant="subtle">
				Twelve hues, a semitone apart. The first row is each hue at its truest;
				the rows beneath step from 10K down to K, loud, then drab, then muted.
			</TextBlock>
			<demo-clock>
				{COLORCLOCK.map((hue) => (
					<demo-hue key={hue}>
						<demo-swatch
							data-true
							style={{ background: `var(--chroma-${hue})` }}
						/>
						{[`loud`, `drab`, `muted`].map((loudness) => (
							<demo-scale key={loudness}>
								{DARKNESS.map((step) => (
									<demo-swatch
										key={step}
										style={{
											background: `var(--chroma-${hue}-${loudness}-${step})`,
										}}
									/>
								))}
							</demo-scale>
						))}
						<small>{hue}</small>
					</demo-hue>
				))}
			</demo-clock>
			<TextBlock variant="title-3">the working palette</TextBlock>
			<TextBlock variant="subtle">
				The page's accent and text, and its grounds: tints are lighter and
				shades darker in either scheme; hard steps away from the ink and soft
				toward it, so on a light page hard is the tints and soft the shades, and
				on a dark page the other way round. Change the palette in the toolbar.
			</TextBlock>
			<demo-palette>
				{[
					`--color-accent`,
					`--color-accent-soft`,
					`--color-accent-hard`,
					`--color-accent-drab`,
					`--color-accent-muted`,
					`--bg-shade-3`,
					`--bg-shade-2`,
					`--bg-shade-1`,
					`--bg-color`,
					`--bg-tint-1`,
					`--bg-tint-2`,
					`--bg-tint-3`,
					`--fg-faint`,
					`--fg-soft-3`,
					`--fg-soft-2`,
					`--fg-soft-1`,
					`--fg-color`,
				].map((token) => (
					<demo-chip key={token}>
						<demo-swatch style={{ background: `var(${token})` }} />
						<small>{token.slice(2)}</small>
					</demo-chip>
				))}
			</demo-palette>
		</demo-page>
	)
}

function PaletteSample(props: { name: string }): SpaElement {
	const name = props.name
	return (
		<demo-sample data-palette={name}>
			<TextBlock variant="group-header">{name}</TextBlock>
			<TileGrid>
				<StartTile title="People" count={2}>
					<MetroIcon name="people" />
				</StartTile>
				<StartTile title="Mail">
					<MetroIcon name="mail" />
				</StartTile>
				<StartTile size="wide" title="Calendar">
					31
				</StartTile>
			</TileGrid>
			<TextBlock variant="subtle">Bike ride, 2:00 to 4:00.</TextBlock>
			<LinkButton href="#week">see the whole week</LinkButton>
			<ToggleSwitch header="Reminders" defaultChecked />
			<PushButton>add an appointment</PushButton>
		</demo-sample>
	)
}

/** The palettes: every condition at dawn, by day, at dusk and by night. */
export function Skies(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Metro for the web" title="skies" />
			<TextBlock variant="subtle">
				A palette for each weather condition at each part of the day. Choose the
				weather and the time from the toolbar, or the live sky, and the page
				fades to it.
			</TextBlock>
			{SKY_CONDITIONS.map((condition) => (
				<demo-board key={condition} data-four>
					{DAYPARTS.map((daypart) => (
						<PaletteSample
							key={daypart}
							name={skyPalette(condition, daypart)}
						/>
					))}
				</demo-board>
			))}
		</demo-page>
	)
}

const ICON_NAMES = Object.keys(ICON_PATHS) as IconName[]

/**
 * Every glyph, bare and at a size where its drawing can be read, then in the
 * ring of an application bar button, then that button in each of its states.
 */
export function Icons(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Metro for the web" title="icons" />
			<TextBlock variant="subtle">
				Strokes of one weight on a square of 26, with square ends. Each takes
				its size and color from the type around it.
			</TextBlock>
			<demo-glyphs>
				{ICON_NAMES.map((name) => (
					<demo-glyph key={name}>
						<MetroIcon name={name} />
						<small>{name}</small>
					</demo-glyph>
				))}
			</demo-glyphs>
			<TextBlock variant="group-header">in the ring</TextBlock>
			<demo-row>
				{ICON_NAMES.map((name) => (
					<IconButton key={name} icon={name} label={name} />
				))}
			</demo-row>
			<TextBlock variant="group-header">a button's states</TextBlock>
			<demo-row>
				<IconButton icon="favorite" label="at rest" showLabel />
				<IconButton icon="favorite" label="on" showLabel pressed />
				<IconButton icon="favorite" label="disabled" showLabel disabled />
			</demo-row>
			<TextBlock variant="group-header">on a tile</TextBlock>
			<TileGrid>
				<StartTile title="Mail">
					<MetroIcon name="mail" />
				</StartTile>
				<StartTile title="Camera">
					<MetroIcon name="camera" />
				</StartTile>
			</TileGrid>
		</demo-page>
	)
}
