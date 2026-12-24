import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"

import type { Disc, Track } from "../model/disc.ts"
import { cueAt, MENU_HEIGHT, menuWidth } from "../model/disc.ts"
import type { PressState } from "../model/protocol.ts"
import { frameUrl, pressAtom, previewUrl } from "./link.ts"
import { typeReadyAtom } from "./MenuPicture.tsx"
import { drawCue, readyType } from "./paint.ts"
import { steady } from "./steady.ts"
import css from "./TrackScreen.module.css"

/** How far apart the video and the page's idea of the time may be. */
const APART = 0.35

/**
 * A track as a television shows it, at a moment or as it plays, with its
 * subtitles drawn as they are on the disc. Until the server has made a copy
 * that a browser can play, it is one frame at a time.
 */
export function TrackScreen(
	props: ForwardableProps<{
		disc: Disc
		track: Track
		time: number
		rolling: boolean
		/** Goes up when the time was gone to, and not only come to. */
		sent?: number
		subtitles?: boolean
		onTime: (time: number) => void
	}>,
): SpaElement {
	const getPress = useGetter(pressAtom) as () => PressState | undefined
	const getReady = useGetter(typeReadyAtom)
	let video: HTMLVideoElement | null = null
	let canvas: HTMLCanvasElement | null = null
	let sizes: ResizeObserver | undefined
	let turn = 0
	const plays = (): boolean =>
		getPress()?.footage.find(({ id }) => id === props.track.footage)
			?.preview === 1
	const words = (): string | undefined =>
		props.subtitles === false
			? undefined
			: cueAt(props.track, props.time)?.words

	const draw = (): void => {
		const paper = canvas?.getContext(`2d`)
		if (!paper) return
		const { height, width } = paper.canvas
		paper.setTransform(1, 0, 0, 1, 0, 0)
		paper.clearRect(0, 0, width, height)
		const said = words()
		if (said === undefined) return
		paper.imageSmoothingQuality = `high`
		paper.drawImage(
			drawCue(props.disc, props.disc.look, said),
			0,
			0,
			width,
			height,
		)
	}
	const run = (): void => {
		turn = requestAnimationFrame(run)
		// While it looks for a place it still says the one it left.
		if (video !== null && !video.seeking && video.readyState > 1)
			props.onTime(video.currentTime)
	}
	const follow = (): void => {
		cancelAnimationFrame(turn)
		if (video === null) return
		const off = Math.abs(video.currentTime - props.time)
		if (off > (props.rolling ? APART : 0.02)) video.currentTime = props.time
		if (props.rolling) {
			void video.play().catch(() => {})
			turn = requestAnimationFrame(run)
		} else video.pause()
	}
	onMount(() => {
		if (canvas === null) return
		sizes = new ResizeObserver(() => {
			if (canvas === null) return
			canvas.width = Math.round(canvas.clientWidth * devicePixelRatio)
			canvas.height = Math.round(canvas.clientHeight * devicePixelRatio)
			draw()
		})
		sizes.observe(canvas)
		void readyType().then(draw)
	})
	onCleanup(() => {
		sizes?.disconnect()
		cancelAnimationFrame(turn)
	})
	onCommit(
		steady(() => [words(), props.disc.look, props.disc.shape, getReady()]),
		draw,
	)
	onCommit(
		steady(() => [
			props.track.footage,
			props.rolling,
			props.sent,
			plays(),
			// While it plays, the time is the video's to say.
			props.rolling ? undefined : props.time,
		]),
		follow,
	)
	return (
		<track-screen
			class={css.class}
			style={{ "aspect-ratio": `${menuWidth(props.disc)} / ${MENU_HEIGHT}` }}
		>
			{plays() ? (
				<video
					key={props.track.footage}
					ref={(element) => {
						video = element
					}}
					src={previewUrl(props.track.footage)}
					playsInline
					preload="auto"
				/>
			) : (
				<img
					src={frameUrl(props.track.footage, props.time, 720)}
					alt=""
					draggable={false}
				/>
			)}
			<canvas
				ref={(element) => {
					canvas = element
				}}
			/>
		</track-screen>
	)
}
