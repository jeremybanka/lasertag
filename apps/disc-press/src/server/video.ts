/*
 * What ffmpeg is told. Everything on a disc is encoded alike: 720 by 480 of
 * pixels that are not square, MPEG-2, with Dolby sound.
 */
import type { Box, Disc, Track } from "../model/disc.ts"
import { FRAME, MENU_HEIGHT, menuWidth } from "../model/disc.ts"
import type { Footage } from "../model/protocol.ts"

const QUIET = [`-hide_banner`, `-nostdin`, `-y`]
const SILENCE = [`-f`, `lavfi`, `-i`, `anullsrc=r=48000:cl=stereo`]

const even = (value: number): number => Math.max(2, Math.round(value / 2) * 2)

function encoding(disc: Disc, rate: number): string[] {
	const aspect = disc.shape === `wide` ? `16:9` : `4:3`
	return [
		...[`-c:v`, `mpeg2video`, `-pix_fmt`, `yuv420p`, `-r`, FRAME.rate],
		...[`-b:v`, `${rate}`, `-maxrate`, `8000000`, `-minrate`, `0`],
		...[`-bufsize`, `1835008`, `-g`, `15`, `-bf`, `2`, `-aspect`, aspect],
		...[`-c:a`, `ac3`, `-b:a`, `192000`, `-ar`, `48000`, `-ac`, `2`],
		...[`-f`, `dvd`, `-muxrate`, `10080000`, `-packetsize`, `2048`],
	]
}

/** A track whole, with a band at its sides or over it if it is another shape. */
export function trackArgs(
	disc: Disc,
	track: Track,
	footage: Footage,
	source: string,
	rate: number,
	into: string,
): string[] {
	const shape = menuWidth(disc) / MENU_HEIGHT
	const wide = footage.aspect >= shape
	const width = wide
		? FRAME.width
		: even((FRAME.width * footage.aspect) / shape)
	const height = wide
		? even((FRAME.height * shape) / footage.aspect)
		: FRAME.height
	const picture = [
		`fps=${FRAME.rate}`,
		`scale=${width}:${height}`,
		`pad=${FRAME.width}:${FRAME.height}:(ow-iw)/2:(oh-ih)/2`,
		`format=yuv420p`,
	].join(`,`)
	// A player goes to a chapter only where a picture is whole.
	const marks = track.chapters
		.map(({ at }) => Math.max(0, at - track.from).toFixed(3))
		.join(`,`)
	return [
		...QUIET,
		...[`-ss`, `${track.from}`, `-t`, `${track.to - track.from}`, `-i`, source],
		...(footage.sound ? [] : SILENCE),
		...[`-map`, `0:v:0`, `-map`, footage.sound ? `0:a:0` : `1:a:0`],
		...[`-t`, `${track.to - track.from}`, `-vf`, picture],
		...(footage.sound ? [`-af`, `aresample=async=1:first_pts=0`] : []),
		...encoding(disc, rate),
		...[`-force_key_frames`, marks, `-progress`, `pipe:1`, into],
	]
}

/**
 * The part of a picture that fills a box of another shape, from its middle.
 *
 * @internal
 */
export function coverCrop(aspect: number, box: number): string {
	return aspect > box
		? `crop=in_w*${(box / aspect).toFixed(5)}:in_h`
		: `crop=in_w:in_h*${(aspect / box).toFixed(5)}`
}

/** A clip for a menu, at the size it is there, and with nothing lost yet. */
export function clipArgs(
	source: string,
	clip: { at: number; to: number },
	aspect: number,
	shape: number,
	size: Pick<Box, `height` | `width`>,
	into: string,
): string[] {
	const picture = [
		coverCrop(aspect, shape),
		`scale=${size.width}:${size.height}`,
		`setsar=1`,
		`fps=${FRAME.rate}`,
	].join(`,`)
	return [
		...QUIET,
		...[`-ss`, `${clip.at}`, `-t`, `${clip.to - clip.at}`, `-i`, source],
		...[`-an`, `-vf`, picture, `-c:v`, `ffv1`, into],
	]
}

export type MenuInput =
	| { plate: string }
	| { clip: string; at: Pick<Box, `x` | `y`> }

/**
 * A menu: plates and clips laid over each other, for as long as its longest
 * clip. The shorter ones go round again.
 */
export function menuArgs(
	disc: Disc,
	layers: readonly MenuInput[],
	seconds: number,
	into: string,
): string[] {
	const inputs = layers.flatMap((layer) =>
		`plate` in layer
			? [`-loop`, `1`, `-framerate`, FRAME.rate, `-i`, layer.plate]
			: [`-stream_loop`, `-1`, `-i`, layer.clip],
	)
	const steps = layers.map((layer, index) => {
		const at = `clip` in layer ? `${layer.at.x}:${layer.at.y}` : `0:0`
		return `[p${index}][${index + 1}:v]overlay=${at}:format=auto[p${index + 1}]`
	})
	const ground = `color=c=black:s=${FRAME.width}x${FRAME.height}:r=${FRAME.rate}`
	return [
		...QUIET,
		...[`-f`, `lavfi`, `-i`, ground, ...inputs, ...SILENCE],
		`-filter_complex`,
		[
			`[0:v]format=rgb24[p0]`,
			...steps,
			`[p${layers.length}]format=yuv420p[v]`,
		].join(`;`),
		...[`-map`, `[v]`, `-map`, `${layers.length + 1}:a`],
		...[`-t`, seconds.toFixed(3), ...encoding(disc, 7_000_000), into],
	]
}

/** One frame, `height` pixels high, in the shape it is shown in. */
export function frameArgs(
	source: string,
	footage: Footage,
	at: number,
	height: number,
	into: string,
): string[] {
	const width = even(height * footage.aspect)
	return [
		...QUIET,
		...[`-ss`, `${at}`, `-i`, source, `-frames:v`, `1`],
		...[`-vf`, `scale=${width}:${height},setsar=1`, `-q:v`, `3`, into],
	]
}

/** A small copy that any browser plays. */
export function previewArgs(
	source: string,
	footage: Footage,
	into: string,
): string[] {
	const height = 360
	return [
		...QUIET,
		...[`-i`, source, `-map`, `0:v:0`, `-map`, `0:a:0?`],
		...[`-vf`, `scale=${even(height * footage.aspect)}:${height},setsar=1`],
		...[`-c:v`, `libx264`, `-preset`, `veryfast`, `-crf`, `25`],
		...[`-pix_fmt`, `yuv420p`, `-g`, `30`, `-c:a`, `aac`, `-ac`, `2`],
		...[`-b:a`, `128k`, `-movflags`, `+faststart`, `-progress`, `pipe:1`, into],
	]
}

/** How far ffmpeg says it is, in seconds, if a line of its progress says so. */
export function secondsDone(line: string): number | undefined {
	const time = /^out_time_us=(\d+)/.exec(line)
	return time === null ? undefined : Number(time[1]) / 1e6
}

/** What ffprobe says of a file, as far as a disc cares. */
export function readProbe(
	json: string,
): Pick<Footage, `aspect` | `height` | `seconds` | `sound`> {
	type Stream = {
		codec_type?: string
		width?: number
		height?: number
		duration?: string
		sample_aspect_ratio?: string
		disposition?: { attached_pic?: number }
		side_data_list?: { rotation?: number }[]
	}
	const said = JSON.parse(json) as {
		streams?: Stream[]
		format?: { duration?: string }
	}
	const picture = said.streams?.find(
		(stream) =>
			stream.codec_type === `video` && stream.disposition?.attached_pic !== 1,
	)
	const { width = 0, height = 0 } = picture ?? {}
	if (picture === undefined || width === 0 || height === 0)
		throw new Error(`there is no video in it`)
	const seconds = Number(said.format?.duration ?? picture.duration)
	if (!Number.isFinite(seconds) || seconds <= 0)
		throw new Error(`it does not say how long it is`)
	const [across = 1, down = 1] = (picture.sample_aspect_ratio ?? `1:1`)
		.split(`:`)
		.map(Number)
	const pixel = across > 0 && down > 0 ? across / down : 1
	const turn = picture.side_data_list?.find(
		({ rotation }) => rotation !== undefined,
	)?.rotation
	const turned = turn !== undefined && Math.abs(turn) % 180 === 90
	const aspect = (width * pixel) / height
	return {
		seconds,
		aspect: turned ? 1 / aspect : aspect,
		height: turned ? width : height,
		sound: said.streams?.some((each) => each.codec_type === `audio`) === true,
	}
}
