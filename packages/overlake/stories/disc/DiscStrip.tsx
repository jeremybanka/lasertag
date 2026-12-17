import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import type { Disc } from "./disc-data.ts"
import { chapterAt, chapterEnd, clock, STILLS } from "./disc-data.ts"
import { discSelector, momentAtom, show, showingAtom } from "./disc-state.ts"
import { DiscScreen } from "./DiscScreen.tsx"
import css from "./DiscStrip.module.css"

const share = (disc: Disc, time: number): string =>
	`${((time - disc.from) / (disc.to - disc.from)) * 100}%`

/**
 * The whole disc in one line: its menus, its subtitles, then the feature from
 * end to end, with a still for each chapter and a mark under each subtitle.
 * Press a menu or the subtitles to have them in the picture, with everything
 * about them in the words, or anywhere along the feature for that moment.
 * What can be worked on has a stamp with its name under it. It stands in for a switch between a menu editor and a subtitle editor: there
 * is one picture, and the strip says what is in it.
 */
export function DiscStrip(): SpaElement {
	const getDisc = useGetter(discSelector)
	const getShowing = useGetter(showingAtom)
	const getMoment = useGetter(momentAtom)
	const menu = (): string | undefined => {
		const showing = getShowing()
		return `menu` in showing ? showing.menu : undefined
	}
	const time = (): number | undefined => {
		const showing = getShowing()
		return `time` in showing ? showing.time : undefined
	}
	const said = (): string => {
		const now = time()
		return now === undefined
			? `the feature`
			: `${getDisc().chapters[chapterAt(getDisc(), now)]?.name}, ${clock(now)}`
	}
	return (
		<disc-strip class={css.class}>
			{getDisc().menus.map(({ id }) => (
				<button
					key={id}
					type="button"
					aria-pressed={menu() === id}
					onClick={() => {
						show({ menu: id })
					}}
				>
					<DiscScreen disc={getDisc()} menu={id} />
					<small>{id}</small>
				</button>
			))}
			<button
				type="button"
				aria-pressed={time() !== undefined}
				onClick={() => {
					show({ time: getMoment() })
				}}
			>
				<DiscScreen disc={getDisc()} time={getMoment()} />
				<small>subtitles</small>
			</button>
			<feature-run data-showing={time() === undefined ? undefined : ``}>
				<run-stills>
					{getDisc().chapters.map((chapter, index) => (
						<run-chapter
							key={chapter.name}
							style={{
								left: share(getDisc(), chapter.at),
								right: `calc(100% - ${share(getDisc(), chapterEnd(getDisc(), index))})`,
							}}
						>
							<img src={STILLS[chapter.name]} alt="" draggable={false} />
							<small>{chapter.name}</small>
						</run-chapter>
					))}
					{getDisc().cues.map((cue) => (
						<run-cue
							key={cue.id}
							style={{
								left: share(getDisc(), cue.from),
								right: `calc(100% - ${share(getDisc(), cue.to)})`,
							}}
						/>
					))}
					{time() === undefined ? null : (
						<run-head style={{ left: share(getDisc(), time() ?? 0) }} />
					)}
				</run-stills>
				<input
					type="range"
					aria-label="Moment in the feature"
					aria-valuetext={said()}
					min={getDisc().from}
					max={getDisc().to}
					step={0.1}
					value={time() ?? getDisc().from}
					onPointerDown={(event) => {
						// The thumb has no width, so the press is the moment.
						const box = event.currentTarget.getBoundingClientRect()
						const { from, to } = getDisc()
						const along = (event.clientX - box.left) / box.width
						show({ time: from + (to - from) * Math.min(1, Math.max(0, along)) })
					}}
					onInput={(event) => {
						show({ time: event.currentTarget.valueAsNumber })
					}}
				/>
			</feature-run>
		</disc-strip>
	)
}
