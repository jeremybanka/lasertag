import type { SpaElement } from "@atom.io/spa"

import type { CueLook, Disc, Layer } from "./disc-data.ts"
import {
	chapterAt,
	chapterEnd,
	cueAt,
	PICTURE_HEIGHT,
	PICTURE_WIDTH,
	STILLS,
} from "./disc-data.ts"
import { menuNamed } from "./disc-state.ts"
import css from "./DiscScreen.module.css"

/** Where a layer is, as shares of the picture. */
export function place(layer: Layer): Record<string, string> {
	return {
		left: `${(layer.x / PICTURE_WIDTH) * 100}%`,
		top: `${(layer.y / PICTURE_HEIGHT) * 100}%`,
		width: `${(layer.width / PICTURE_WIDTH) * 100}%`,
		height: `${(layer.height / PICTURE_HEIGHT) * 100}%`,
	}
}

/** How the subtitles are set, for the one on screen and the hand on it. */
export function cueStyle(look: CueLook): Record<string, number | string> {
	return {
		"--cue-size": look.size,
		"--cue-y": look.y,
		"--cue-outline": look.outline,
		"--cue-shadow": look.shadow,
		"--cue-ground": look.ground,
		"text-align": look.align,
	}
}

/**
 * What a television shows: a menu, or the feature at a moment, with its cue.
 * It is drawn in the disc's own pixels at whatever size it is given, so the
 * picture being edited, the one in the player and the stamps on the strip are
 * one component. `lit` is the button the player's remote is on.
 */
export function DiscScreen(props: {
	disc: Disc
	menu?: string | undefined
	time?: number
	lit?: string | undefined
	subtitles?: boolean
	/** What is being written over it, which is not shown twice. */
	writing?: string | undefined
}): SpaElement {
	const chapter = (): number => chapterAt(props.disc, props.time ?? 0)
	/** How far through its chapter the feature is, which pans the still. */
	const pan = (): number => {
		const from = props.disc.chapters[chapter()]?.at ?? 0
		const to = chapterEnd(props.disc, chapter())
		return Math.min(1, Math.max(0, ((props.time ?? 0) - from) / (to - from)))
	}
	const cue = (): string | undefined =>
		props.subtitles === false || props.writing === `cue`
			? undefined
			: cueAt(props.disc, props.time ?? 0)?.words
	return (
		<disc-screen class={css.class}>
			{props.menu === undefined ? (
				<feature-frame style={{ "--pan": pan() }}>
					<img
						src={STILLS[props.disc.chapters[chapter()]?.name ?? ``]}
						alt=""
						draggable={false}
					/>
					{cue() === undefined ? null : (
						<p style={cueStyle(props.disc.look)}>
							<span>{cue()}</span>
						</p>
					)}
				</feature-frame>
			) : (
				menuNamed(props.disc, props.menu)?.layers.map((layer) => (
					<menu-layer
						key={layer.id}
						data-kind={layer.kind}
						data-lit={props.lit === layer.id ? `` : undefined}
						data-writing={props.writing === layer.id ? `` : undefined}
						style={{ ...place(layer), "--layer-size": layer.size }}
					>
						{layer.kind === `art` ? (
							<img src={STILLS[layer.still ?? ``]} alt="" draggable={false} />
						) : layer.kind === `rect` ? null : (
							layer.words
						)}
					</menu-layer>
				))
			)}
		</disc-screen>
	)
}
