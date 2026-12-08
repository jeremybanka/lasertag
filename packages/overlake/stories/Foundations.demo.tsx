import type { SpaElement } from "@atom.io/spa"

import { COLORCLOCK } from "../src/colorclock.ts"
import type { IconName } from "../src/icons.ts"
import { ICON_PATHS } from "../src/icons.ts"
import { IconButton } from "../src/IconButton.tsx"
import { LinkButton } from "../src/LinkButton.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PALETTE_NAMES } from "../src/palettes.ts"
import { PushButton } from "../src/PushButton.tsx"
import { DAYPARTS, SKIES, SKY_CONDITIONS, skyPalette } from "../src/sky.ts"
import { StartTile } from "../src/StartTile.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TileGrid } from "../src/TileGrid.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"

const DARKNESS = [`10`, `20`, `30`, `40`, `60`, `80`, `k`]
const WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800]

export function TypeRamp(): SpaElement {
	return (
		<demo-page data-wide>
			<PageHeader application="Metro for the web" title="typography" />
			<TextBlock variant="huge">huge</TextBlock>
			<TextBlock variant="title-1">title one, 72</TextBlock>
			<TextBlock variant="title-2">title two</TextBlock>
			<TextBlock variant="title-3">title three</TextBlock>
			<TextBlock variant="extra-large">extra large, 42.67</TextBlock>
			<TextBlock variant="large">large, 32</TextBlock>
			<TextBlock variant="group-header">group header</TextBlock>
			<TextBlock>
				Normal, 20. Content, not chrome: the type is the interface.
			</TextBlock>
			<TextBlock variant="subtle">Subtle, for the second line.</TextBlock>
			<TextBlock variant="accent">
				Accent, for the one thing that is new.
			</TextBlock>
			<TextBlock variant="small">Small, 18.67, for the fine print.</TextBlock>
		</demo-page>
	)
}

export function BrahminWeights(): SpaElement {
	return (
		<demo-page data-wide>
			<PageHeader application="Metro for the web" title="brahmin" />
			{WEIGHTS.map((weight) => (
				<demo-weight key={weight} style={{ "font-weight": weight }}>
					{weight} pack my box with five dozen liquor jugs
				</demo-weight>
			))}
		</demo-page>
	)
}

export function Colorclock(): SpaElement {
	return (
		<demo-page data-wide>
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
				Bold mode. One loud accent on black, with its two trine partners muted
				into the ink and the paper. Change the accent in the toolbar.
			</TextBlock>
			<demo-palette>
				{[
					`--color-accent`,
					`--color-accent-soft`,
					`--color-accent-hard`,
					`--color-accent-drab`,
					`--color-accent-muted`,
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

function PaletteSample(props: { name?: string }): SpaElement {
	const name = props.name ?? `colorclock`
	// The Colorclock takes its hour from the accent toolbar.
	const accent =
		name === `colorclock`
			? document.documentElement.dataset[`accent`]
			: undefined
	return (
		<demo-sample data-palette={name} data-accent={accent}>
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

/** Every palette at once, each in its own `data-palette` scope. */
export function Palettes(): SpaElement {
	return (
		<demo-page data-wide>
			<PageHeader application="Metro for the web" title="palettes" />
			<TextBlock variant="subtle">
				The first is the Colorclock, with the accent from the toolbar. Then
				Metro's dark theme with two accents, and the six Andrew Kim proposed in
				2012. Pick one for everything from the toolbar.
			</TextBlock>
			<demo-board>
				<PaletteSample />
				{PALETTE_NAMES.filter((name) => !(name in SKIES)).map((name) => (
					<PaletteSample key={name} name={name} />
				))}
			</demo-board>
		</demo-page>
	)
}

/** The sky palettes: every condition at dawn, by day, at dusk and by night. */
export function Skies(): SpaElement {
	return (
		<demo-page data-wide>
			<PageHeader application="Metro for the web" title="skies" />
			<TextBlock variant="subtle">
				A palette for each weather condition at each part of the day. Pick one
				from the palette toolbar and the page fades to it.
			</TextBlock>
			{SKY_CONDITIONS.map((condition) => (
				<demo-board key={condition}>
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

export function Icons(): SpaElement {
	return (
		<demo-page data-wide>
			<PageHeader application="Metro for the web" title="icons" />
			<demo-row>
				{(Object.keys(ICON_PATHS) as IconName[]).map((name) => (
					<IconButton key={name} icon={name} label={name} showLabel />
				))}
			</demo-row>
		</demo-page>
	)
}
