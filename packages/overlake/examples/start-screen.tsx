import "overlake/globals.css"
import "overlake/components.css"

import { render } from "@atom.io/spa"
import { PageHeader, StartTile, TileGrid } from "overlake"

function StartScreen() {
	return (
		<start-screen>
			<PageHeader application="My phone" title="start" />
			<TileGrid>
				<StartTile title="Mail" count={3} />
				<StartTile title="Music" hue="orange" />
			</TileGrid>
		</start-screen>
	)
}

render(StartScreen, document.body)
