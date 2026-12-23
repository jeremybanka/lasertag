import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onMount,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"
import type { JSX } from "@atom.io/spa/jsx-runtime"

import css from "./LiveTile.module.css"
import { SkyPicture } from "./SkyPicture.tsx"
import { SkyWindow } from "./SkyWindow.tsx"
import {
	enlistLiveTile,
	liveTileAtoms,
	nextLiveTileFace,
} from "./state/live-tiles.ts"
import { tilt } from "./tilt.ts"

/**
 * A tile that surfaces new information by itself. Its title block slides over
 * its artwork, and, when it has a `message`, it turns over to show it.
 *
 * Its name is always in its lower left corner, as a Start tile's is, except
 * while the title block has the tile. While the block is half way over, the
 * artwork draws back into the half it leaves, whole. A title too long for
 * the block at full size is set smaller, never cut off.
 *
 * `image` is a photograph, or several: given a list, the tile goes through
 * them, each drifting slowly, before its title comes over.
 *
 * Every live tile on a page shares one schedule, so they never all move at
 * once. Set `frozen` to keep a tile still.
 */
export function LiveTile(
	props: ForwardableProps<{
		title: string
		image?: string | readonly string[]
		children?: Children
		message?: string
		notification?: string
		size?: `medium` | `wide`
		frozen?: boolean
		onClick?: JSX.IntrinsicElements[`button`][`onClick`]
	}>,
): SpaElement {
	const id = useId()
	const getFace = useGetter(liveTileAtoms, id)
	const setFace = useSetter(liveTileAtoms, id)
	const dispose = useDisposal()
	const getImages = (): readonly string[] =>
		props.image === undefined ? [] : [props.image].flat()
	let leave = (): void => {}
	onMount(() => {
		leave = enlistLiveTile(() => {
			if (props.frozen) return
			const canFlip = props.message !== undefined
			setFace((face) =>
				nextLiveTileFace(face, canFlip, getImages().length || 1),
			)
		})
	})
	onCleanup(() => {
		leave()
		dispose(liveTileAtoms, id)
	})
	return (
		<live-tile
			class={css.class}
			data-size={props.size ?? `medium`}
			data-state={getFace().state}
			data-previous={getFace().previous}
		>
			<button type="button" data-content="" onClick={props.onClick} {...tilt}>
				<tile-flipper>
					<tile-front>
						<SkyWindow depth="tile" />
						<tile-panel>
							<tile-title style={{ "--title-length": props.title.length }}>
								<strong>{props.title}</strong>
							</tile-title>
							{getImages().length > 0 ? (
								<tile-pictures>
									{getImages().map((image, index, all) => (
										<tile-picture
											key={image}
											data-showing={
												getFace().picture % all.length === index
													? ``
													: undefined
											}
										>
											<SkyPicture src={image} alt="" />
										</tile-picture>
									))}
								</tile-pictures>
							) : (
								<tile-art>{props.children}</tile-art>
							)}
							<small data-picture={getImages().length > 0 ? `` : undefined}>
								{props.title}
							</small>
						</tile-panel>
					</tile-front>
					<tile-back>
						<SkyWindow depth="tile" />
						<b>{props.notification}</b>
						<p>{props.message}</p>
						<strong>{props.title}</strong>
					</tile-back>
				</tile-flipper>
			</button>
		</live-tile>
	)
}
