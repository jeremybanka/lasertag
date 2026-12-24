import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import type { Disc, Track } from "../model/disc.ts"
import { clock, counted } from "../model/disc.ts"
import { discSelector, showTrack, trackInHandSelector } from "./disc-state.ts"
import { LineList } from "./LineList.tsx"
import { frameUrl } from "./link.ts"
import css from "./TrackList.module.css"

/** The tracks on the disc, in the order that they are on it. */
export function TrackList(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getTrack = useGetter(trackInHandSelector) as () => Track | undefined
	return (
		<track-list class={css.class}>
			<LineList
				label="Tracks"
				empty="none yet: add footage, and then put it on the disc"
				lines={(getDisc()?.tracks ?? []).map((track) => ({
					id: track.id,
					words: track.name,
					under: counted(track.chapters.length, `chapter`),
					tail: clock(track.to - track.from),
					picture: (
						<img src={frameUrl(track.footage, track.from + 1, 96)} alt="" />
					),
					current: track.id === getTrack()?.id,
					onPress: () => showTrack(track),
				}))}
			/>
		</track-list>
	)
}
