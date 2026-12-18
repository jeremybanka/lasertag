import type { SpaElement } from "@atom.io/spa"
import { useSetter } from "@atom.io/spa"

import { FeatherGroup } from "../src/FeatherGroup.tsx"
import { LiveTile } from "../src/LiveTile.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { StartTile } from "../src/StartTile.tsx"
import { StatusBar } from "../src/StatusBar.tsx"
import {
	turnstileAtoms,
	turnstileBackward,
	turnstileForward,
} from "../src/state/turnstile.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { TileGrid } from "../src/TileGrid.tsx"
import { TurnstileView } from "../src/TurnstileView.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { DAWN, DUSK, FACES, NIGHT } from "./pictures.ts"

const START = `demo-start`

function StartPage(): SpaElement {
	const go = useSetter(turnstileAtoms, START)
	const launch = (): void => {
		go(turnstileForward(`application`))
	}
	return (
		<demo-screen data-start="">
			<StatusBar
				time="09:41"
				clock={12}
				signal={4}
				network="3G"
				wifi={3}
				battery={72}
			/>
			<TileGrid feather={0}>
				<StartTile title="People" count={3} onClick={launch}>
					<MetroIcon name="people" />
				</StartTile>
				<LiveTile
					title="Messaging"
					notification="2 new"
					message="Ana: are we still on for six? I can bring the prints."
					onClick={launch}
				>
					<MetroIcon name="mail" />
				</LiveTile>
				<LiveTile
					size="wide"
					title="Pictures"
					image={[DUSK, NIGHT, DAWN]}
					onClick={launch}
				/>
				<StartTile title="Camera" onClick={launch}>
					<MetroIcon name="camera" />
				</StartTile>
				<LiveTile
					title="Calendar"
					notification="10:30"
					message="Design review. Studio B, bring the type specimens."
					onClick={launch}
				>
					3
				</LiveTile>
				<StartTile title="Music" onClick={launch}>
					<MetroIcon name="play" />
				</StartTile>
				<StartTile title="Alarms" count={1} onClick={launch}>
					<MetroIcon name="clock" />
				</StartTile>
			</TileGrid>
		</demo-screen>
	)
}

function ApplicationPage(): SpaElement {
	const go = useSetter(turnstileAtoms, START)
	return (
		<demo-screen>
			<FeatherGroup>
				<PageHeader application="Start" title="application" />
				<TextBlock variant="subtle">
					Every tile opens this page. The tile you pressed was the last to
					leave. Go back and the tiles return the way they went.
				</TextBlock>
				<PushButton
					onClick={() => {
						go(turnstileBackward(`start`))
					}}
				>
					back
				</PushButton>
			</FeatherGroup>
		</demo-screen>
	)
}

const START_PAGES = { start: StartPage, application: ApplicationPage }

export function StartScreen(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<TurnstileView name={START} initial="start" pages={START_PAGES} feather />
		</demo-phone>
	)
}

/** Every kind of tile, each kind in a grid of its own. */
export function TileSizes(): SpaElement {
	return (
		<demo-page data-wide>
			<PageGround />
			<PageHeader application="Tiles" title="sizes" />
			<demo-row data-top>
				<demo-stack>
					<TextBlock variant="subtle">Medium and wide</TextBlock>
					<TileGrid>
						<StartTile title="Medium">
							<MetroIcon name="favorite" />
						</StartTile>
						<StartTile title="With a count" count={12}>
							<MetroIcon name="download" />
						</StartTile>
						<StartTile size="wide" title="Wide">
							<MetroIcon name="search" />
						</StartTile>
						<StartTile title="A name too long for its tile">
							<MetroIcon name="clock" />
						</StartTile>
						<StartTile title="A number">31</StartTile>
					</TileGrid>
				</demo-stack>
				<demo-stack>
					<TextBlock variant="subtle">People and documents</TextBlock>
					<TileGrid>
						<StartTile
							title="Ana"
							image={FACES[`Ana Ferreira`]}
							sign="Ana Ferreira"
						/>
						<StartTile title="Kofi" sign="Kofi Mensah" />
						<StartTile title="Sana" sign="Sana Qureshi" count={2} />
						<StartTile title="Sheet 14" sign="Sheet 14" />
					</TileGrid>
				</demo-stack>
				<demo-stack>
					<TextBlock variant="subtle">Live</TextBlock>
					<TileGrid>
						<LiveTile title="Frozen" frozen>
							<MetroIcon name="list" />
						</LiveTile>
						<LiveTile
							title="Live"
							notification="live"
							message="This one turns over when its turn comes."
						>
							<MetroIcon name="edit" />
						</LiveTile>
						<LiveTile title="Messaging" frozen>
							<MetroIcon name="mail" />
						</LiveTile>
						<LiveTile title="Pictures" image={DUSK} frozen />
					</TileGrid>
				</demo-stack>
			</demo-row>
		</demo-page>
	)
}
