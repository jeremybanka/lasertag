import type { Children, SpaElement } from "@atom.io/spa"

import { ContourBackdrop } from "../src/ContourBackdrop.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import type { PaletteName } from "../src/palettes.ts"
import type { SkyDepth } from "../src/sky-windows.ts"
import type { Span } from "../src/SkyLight.tsx"
import { SkyLight } from "../src/SkyLight.tsx"
import { SkyWindow } from "../src/SkyWindow.tsx"
import css from "./ScreenSketch.module.css"

type Opening = { x: Span; y?: Span; lean?: number }

/** A small screen, with real skylights cut in it. */
export function ScreenSketch(props: {
	lights?: readonly Opening[]
	depth?: SkyDepth
	/** Under a sky of its own, whatever the reader’s is. */
	palette?: PaletteName
	/** As wide as a phone, or a square as small as a part of a figure. */
	shape?: `tall` | `square`
	/** Where the words are: over the whole screen, unless they keep left. */
	words?: `left` | `foot`
	/** Land, on the page or, wrongly, in its first opening. */
	land?: `page` | `opening`
	bar?: boolean
	/** Something in front of the page: glass, or, wrongly, a card. */
	over?: Children
	card?: boolean
	title?: string
	/** A second line as large as the title. */
	more?: string
	note?: string
	/** What is in its list. */
	lines?: readonly string[]
}): SpaElement {
	const first = (): Opening => props.lights?.[0] ?? { x: [0, 1] }
	const land = () => (
		<ContourBackdrop seed={7} scale={130} levels={16} strength={0.3} />
	)
	return (
		<screen-sketch
			class={css.class}
			data-palette={props.palette}
			data-shape={props.shape}
		>
			{props.land === `page` ? land() : null}
			{props.lights?.map((light) => (
				<SkyLight
					key={light.x.join()}
					depth={props.depth ?? `deep`}
					{...light}
				/>
			))}
			{props.land === `opening` ? (
				<screen-land
					style={{
						left: `${first().x[0] * 100}%`,
						right: `${(1 - first().x[1]) * 100}%`,
					}}
				>
					{land()}
				</screen-land>
			) : null}
			<screen-words data-at={props.words} data-clear="">
				{props.title === undefined ? null : <strong>{props.title}</strong>}
				{props.more === undefined ? null : <strong>{props.more}</strong>}
				{props.note === undefined ? null : <small>{props.note}</small>}
				{props.lines?.map((line) => (
					<p key={line}>{line}</p>
				))}
			</screen-words>
			{props.over === undefined ? null : (
				<screen-over data-card={props.card ? `` : undefined}>
					{props.card ? null : <SkyWindow />}
					{props.over}
				</screen-over>
			)}
			{props.bar ? (
				<screen-bar>
					<SkyWindow />
					<MetroIcon name="add" />
					<MetroIcon name="search" />
				</screen-bar>
			) : null}
		</screen-sketch>
	)
}
