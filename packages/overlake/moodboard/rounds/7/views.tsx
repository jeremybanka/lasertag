import type { SpaElement } from "@atom.io/spa"

import { DitherBackdrop } from "../../../src/DitherBackdrop.tsx"
import { FrostedPane } from "../../../src/FrostedPane.tsx"
import { PageGround } from "../../../src/PageGround.tsx"
import { PageHeader } from "../../../src/PageHeader.tsx"
import { SkyBackdrop } from "../../../src/SkyBackdrop.tsx"
import { StartTile } from "../../../src/StartTile.tsx"
import { TextBlock } from "../../../src/TextBlock.tsx"
import { TileGrid } from "../../../src/TileGrid.tsx"
import { PictureBoard } from "../../../stories/cast/CastBoard.tsx"
import { Buttons, Choices, DatePage } from "../../../stories/Controls.demo.tsx"
import { Overview, Rail, Workbench } from "../../../stories/Desktop.demo.tsx"
import { Progress } from "../../../stories/Feedback.demo.tsx"
import { Badges, People } from "../../../stories/Lists.demo.tsx"
import { FACES } from "../../../stories/pictures.ts"
import type { ViewName } from "./cards.ts"

/** The same people as tiles, some with a count. */
function Pictures(): SpaElement {
	return (
		<picture-tiles>
			<PageGround />
			<TileGrid>
				<StartTile
					title="Ana"
					image={FACES[`Ana Ferreira`]}
					sign="Ana Ferreira"
					count={2}
				/>
				<StartTile title="Kofi" sign="Kofi Mensah" count={5} />
				<StartTile
					title="Lin"
					image={FACES[`Lin Wei`]}
					sign="Lin Wei"
					count={12}
				/>
				<StartTile title="Sana" sign="Sana Qureshi" />
				<StartTile title="Arjun" image={FACES[`Arjun Rao`]} sign="Arjun Rao" />
			</TileGrid>
		</picture-tiles>
	)
}

function Headings(): SpaElement {
	return (
		<heading-page>
			<PageGround />
			<PageHeader application="Ridge Office" title="the gate" />
			<TextBlock variant="title-3">Closed until Thursday</TextBlock>
			<TextBlock>
				The north gate stays closed while the culvert is replaced. The south
				gate keeps its usual hours.
			</TextBlock>
			<TextBlock variant="title-3">If you are surveying</TextBlock>
			<TextBlock>
				Come in by the station road and sign the log at the desk. The key to the
				lookout is kept there too.
			</TextBlock>
			<TextBlock variant="title-3">After that</TextBlock>
			<TextBlock>
				Both gates open at seven, and the lot has room for six cars.
			</TextBlock>
		</heading-page>
	)
}

/** What was tried as a ground and lost to windows, contours and grain. */
function Leaving(): SpaElement {
	return (
		<leaving-three>
			<leaving-one>
				<SkyBackdrop />
				<TextBlock variant="large">sky behind a page</TextBlock>
			</leaving-one>
			<leaving-one>
				<DitherBackdrop rows={7} level={3} />
				<TextBlock variant="large">dither</TextBlock>
			</leaving-one>
			<leaving-one>
				<SkyBackdrop />
				<FrostedPane bleed={3}>
					<TextBlock variant="large">frosted pane</TextBlock>
				</FrostedPane>
			</leaving-one>
		</leaving-three>
	)
}

export const VIEWS: Record<ViewName, () => SpaElement> = {
	choices: Choices,
	counts: Badges,
	date: DatePage,
	desk: Workbench,
	faces: PictureBoard,
	headings: Headings,
	hover: Buttons,
	jump: People,
	overview: Overview,
	pictures: Pictures,
	progress: Progress,
	rail: Rail,
	retired: Leaving,
}

/** What has to be pressed before a view shows what it is for. */
export const PREPARE: Partial<Record<ViewName, () => void>> = {
	jump: () => {
		document
			.querySelector<HTMLElement>(`long-list button[aria-haspopup="dialog"]`)
			?.click()
	},
	choices: () => {
		document
			.querySelector(`radio-button`)
			?.scrollIntoView({ block: `center`, behavior: `instant` })
	},
}
