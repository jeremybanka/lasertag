/** Frames and clips of the footage, for a canvas to draw. */
import { atom, setState } from "atom.io"

import type { FootageItem } from "../model/disc.ts"
import type { FrameHeight } from "./link.ts"
import { footageOf, frameUrl, previewUrl } from "./link.ts"
import type { Picture, Pictures } from "./paint.ts"

/** Goes up when a picture arrives, for whatever was drawn without it. */
export const arrivedAtom = atom<number>({ key: `arrived`, default: 0 })

const frames = new Map<string, Promise<HTMLImageElement>>()
const here = new Map<string, HTMLImageElement>()

/** A frame, asked for once. */
export function frame(url: string): Promise<HTMLImageElement> {
	const asked = frames.get(url)
	if (asked !== undefined) return asked
	const image = new Image()
	image.src = url
	const coming = image.decode().then(
		() => {
			here.set(url, image)
			setState(arrivedAtom, (count) => count + 1)
			return image
		},
		(error: unknown) => {
			// It may be there the next time.
			frames.delete(url)
			throw error
		},
	)
	coming.catch(() => {})
	frames.set(url, coming)
	return coming
}

function pictureOf(image: HTMLImageElement): Picture {
	return {
		source: image,
		width: image.naturalWidth,
		height: image.naturalHeight,
	}
}

/** The frame that each thing shows, or the first of a clip. */
export function stills(height: FrameHeight): Pictures {
	return ({ at }, footage) => {
		const url = frameUrl(footage, at, height)
		const image = here.get(url)
		if (image === undefined) void frame(url)
		return image && pictureOf(image)
	}
}

/** The clips of a menu, each going round by itself: see `clipReel`. */
export type ClipReel = { pictures: Pictures; stop: () => void }

/** Clips that are on, for as long as someone is looking at them. */
export function clipReel(height: FrameHeight): ClipReel {
	const still = stills(height)
	const videos = new Map<string, HTMLVideoElement>()
	const videoOf = (
		{ at, id, to = at }: FootageItem,
		footage: string,
	): HTMLVideoElement => {
		const key = `${id}/${footage}`
		let video = videos.get(key)
		if (video === undefined) {
			video = document.createElement(`video`)
			video.src = previewUrl(footage)
			video.muted = true
			video.playsInline = true
			video.currentTime = at
			void video.play().catch(() => {})
			videos.set(key, video)
		}
		if (video.currentTime < at - 0.2 || video.currentTime >= to) {
			if (!video.seeking) video.currentTime = at
			if (video.paused) void video.play().catch(() => {})
		}
		return video
	}
	return {
		pictures: (item, footage) => {
			if (item.to === undefined || footageOf(footage)?.preview !== 1)
				return still(item, footage)
			const video = videoOf(item, footage)
			return video.readyState < 2 || video.videoWidth === 0
				? still(item, footage)
				: {
						source: video,
						width: video.videoWidth,
						height: video.videoHeight,
					}
		},
		stop: () => {
			for (const video of videos.values()) {
				video.pause()
				video.removeAttribute(`src`)
				video.load()
			}
			videos.clear()
		},
	}
}
