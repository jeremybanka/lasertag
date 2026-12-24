import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import type { Disc, Track } from "../model/disc.ts"
import { MENU_HEIGHT, menuWidth } from "../model/disc.ts"
import { CueHand } from "./CueHand.tsx"
import {
	discSelector,
	momentAtom,
	rollingAtom,
	trackInHandSelector,
} from "./disc-state.ts"
import { FootageList } from "./FootageList.tsx"
import css from "./TrackBench.module.css"
import { TrackHand } from "./TrackHand.tsx"
import { TrackList } from "./TrackList.tsx"
import { TrackNone } from "./TrackNone.tsx"
import { TrackScreen } from "./TrackScreen.tsx"
import { TrackTimeline } from "./TrackTimeline.tsx"
import { WorkBench } from "./WorkBench.tsx"

/** The tracks: one on the screen, with its chapters and its subtitles. */
export function TrackBench(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getTrack = useGetter(trackInHandSelector) as () => Track | undefined
	const getMoment = useGetter(momentAtom)
	const setMoment = useSetter(momentAtom)
	const getRolling = useGetter(rollingAtom)
	const setRolling = useSetter(rollingAtom)
	return (
		<track-bench class={css.class}>
			<WorkBench
				id="tracks"
				shape={menuWidth(getDisc() ?? { shape: `wide` }) / MENU_HEIGHT}
				stage={
					getDisc() === undefined || getTrack() === undefined ? (
						<TrackNone />
					) : (
						<TrackScreen
							disc={getDisc()!}
							track={getTrack()!}
							time={getMoment()}
							rolling={getRolling()}
							onTime={(time) => {
								const { to } = getTrack()!
								if (time >= to) setRolling(false)
								setMoment(Math.min(time, to - 0.05))
							}}
						/>
					)
				}
				parts={[
					{
						id: `time`,
						name: `timeline`,
						at: `under`,
						view: <TrackTimeline />,
					},
					{ id: `tracks`, name: `tracks`, at: `left`, view: <TrackList /> },
					{ id: `footage`, name: `footage`, at: `left`, view: <FootageList /> },
					{ id: `hand`, name: `in hand`, at: `right`, view: <TrackHand /> },
					{
						id: `cues`,
						name: `subtitles`,
						at: `right`,
						tall: true,
						view: <CueHand />,
					},
				]}
			/>
		</track-bench>
	)
}
