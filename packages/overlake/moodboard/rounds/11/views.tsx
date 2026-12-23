import type { SpaElement } from "@atom.io/spa"

import { MetroIcon } from "../../../src/MetroIcon.tsx"
import { NoiseGrain } from "../../../src/NoiseGrain.tsx"
import { PageGround } from "../../../src/PageGround.tsx"
import { PageHeader } from "../../../src/PageHeader.tsx"
import { PushButton } from "../../../src/PushButton.tsx"
import { SKY_CONDITIONS, skyPalette } from "../../../src/sky.ts"
import { StartTile } from "../../../src/StartTile.tsx"
import { TextBlock } from "../../../src/TextBlock.tsx"
import { TileGrid } from "../../../src/TileGrid.tsx"
import { FACES } from "../../../stories/pictures.ts"
import { People as PeopleList } from "../../../stories/Lists.demo.tsx"
import type { ViewName } from "./cards.ts"

const PHOTOS = {
	tea: new URL(`./photos/tea.webp`, import.meta.url).href,
	peaks: new URL(`./photos/peaks.webp`, import.meta.url).href,
	buns: new URL(`./photos/buns.webp`, import.meta.url).href,
	street: new URL(`./photos/street.webp`, import.meta.url).href,
	fruit: new URL(`./photos/fruit.webp`, import.meta.url).href,
	woods: new URL(`./photos/woods.webp`, import.meta.url).href,
}

const SAYS: Record<keyof typeof PHOTOS, string> = {
	tea: `Tea poured into a white cup`,
	peaks: `Mountains under snow, in the sun`,
	buns: `Cardamom buns on a red checked cloth`,
	street: `A street under deep snow`,
	fruit: `A fruit stall`,
	woods: `Autumn woods from above`,
}

function Photo(props: { of: keyof typeof PHOTOS }): SpaElement {
	return <img src={PHOTOS[props.of]} alt={SAYS[props.of]} />
}

function Faces(): SpaElement {
	return (
		<photo-faces>
			{Object.entries(FACES).map(([name, src]) => (
				<img key={name} src={src} alt={name} />
			))}
		</photo-faces>
	)
}

function Album(): SpaElement {
	return (
		<photo-page>
			<PageGround />
			<PageHeader application="Pictures" title="this winter" />
			<photo-grid>
				<Photo of="fruit" />
				<Photo of="tea" />
				<Photo of="buns" />
				<Photo of="woods" />
				<Photo of="street" />
				<Faces />
			</photo-grid>
		</photo-page>
	)
}

function Story(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Journal" title="snowed in" />
				<Photo of="street" />
				<TextBlock>
					Nobody has dug the cars out yet. The bakery on the corner is open all
					the same.
				</TextBlock>
				<Photo of="buns" />
				<TextBlock variant="subtle">Two left by nine.</TextBlock>
			</demo-screen>
		</demo-phone>
	)
}

function People(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="People" title="family" />
				<Faces />
				<TextBlock variant="subtle">None of these people exists.</TextBlock>
				<PushButton variant="accent">call everyone</PushButton>
			</demo-screen>
		</demo-phone>
	)
}

function Morning(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Journal" title="first up" />
				<Photo of="tea" />
				<TextBlock>The kettle first, and then the mountain.</TextBlock>
				<Photo of="peaks" />
				<TextBlock variant="subtle">Nobody else on the slope.</TextBlock>
			</demo-screen>
		</demo-phone>
	)
}

/** Tiles that keep still, so that only the grade is compared. */
function Start(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen data-start="">
				<TileGrid>
					<StartTile title="Messaging" count={3}>
						<MetroIcon name="mail" />
					</StartTile>
					<StartTile title="Ana" image={FACES[`Ana Ferreira`]} />
					<StartTile size="wide" title="Pictures" image={PHOTOS.woods} />
					<StartTile title="Arjun" image={FACES[`Arjun Rao`]} />
					<StartTile title="Alarms" count={1}>
						<MetroIcon name="clock" />
					</StartTile>
					<StartTile size="wide" title="Bakery" image={PHOTOS.buns} />
				</TileGrid>
			</demo-screen>
		</demo-phone>
	)
}

/** Ten skies, dawn over day, each with the same three pictures. */
function Skies(): SpaElement {
	return (
		<photo-skies>
			{([`dawn`, `day`] as const).map((daypart) =>
				SKY_CONDITIONS.map((condition) => (
					<section
						key={skyPalette(condition, daypart)}
						data-palette={skyPalette(condition, daypart)}
					>
						<NoiseGrain />
						<h2>
							{condition.replace(`-`, ` `)} {daypart}
						</h2>
						<Photo of="fruit" />
						<Photo of="street" />
						<sky-foot>
							<img src={FACES[`Ana Ferreira`] as string} alt="Ana Ferreira" />
							<img src={FACES[`Arjun Rao`] as string} alt="Arjun Rao" />
							<b>tile</b>
						</sky-foot>
					</section>
				)),
			)}
		</photo-skies>
	)
}

export const VIEWS: Record<ViewName, () => SpaElement> = {
	album: Album,
	list: PeopleList,
	morning: Morning,
	people: People,
	skies: Skies,
	start: Start,
	story: Story,
}
