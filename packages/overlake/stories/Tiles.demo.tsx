import type { SpaElement } from "@atom.io/spa"
import { useSetter } from "@atom.io/spa"

import { FeatherGroup } from "../src/FeatherGroup.tsx"
import { LiveTile } from "../src/LiveTile.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { StartTile } from "../src/StartTile.tsx"
import {
	turnstileAtoms,
	turnstileBackward,
	turnstileForward,
} from "../src/state/turnstile.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { TileGrid } from "../src/TileGrid.tsx"
import { TurnstileView } from "../src/TurnstileView.tsx"
import { art } from "./art.ts"

const START = `demo-start`

function StartPage(): SpaElement {
	const go = useSetter(turnstileAtoms, START)
	const launch = (): void => {
		go(turnstileForward(`application`))
	}
	return (
		<demo-screen data-start="">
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
					image={art(`magenta`, `orange`, true)}
					hue="magenta"
					onClick={launch}
				/>
				<StartTile title="Camera" hue="violet" onClick={launch}>
					<MetroIcon name="camera" />
				</StartTile>
				<LiveTile
					title="Calendar"
					notification="10:30"
					message="Design review. Studio B, bring the type specimens."
					hue="teal"
					onClick={launch}
				>
					3
				</LiveTile>
				<StartTile title="Music" hue="orange" onClick={launch}>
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
			<TurnstileView name={START} initial="start" pages={START_PAGES} feather />
		</demo-phone>
	)
}

export function TileSizes(): SpaElement {
	return (
		<demo-page>
			<TileGrid>
				<StartTile title="Medium">
					<MetroIcon name="favorite" />
				</StartTile>
				<StartTile title="With a count" count={12} hue="green">
					<MetroIcon name="download" />
				</StartTile>
				<StartTile size="wide" title="Wide" hue="red">
					<MetroIcon name="search" />
				</StartTile>
				<LiveTile title="Frozen" frozen hue="indigo">
					<MetroIcon name="list" />
				</LiveTile>
				<LiveTile
					title="Live"
					notification="live"
					message="This one turns over when its turn comes."
					hue="pink"
				>
					<MetroIcon name="edit" />
				</LiveTile>
			</TileGrid>
		</demo-page>
	)
}
