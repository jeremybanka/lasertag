import type { SpaElement } from "@atom.io/spa"

import { DiscWorkbench } from "./DiscWorkbench.tsx"
import css from "./SizeFrame.module.css"

/**
 * The workbench at one size, with the size's name over it. Sizes are in
 * reference pixels: 480 is a phone's width.
 *
 * A frame wider than the page is drawn smaller, never cut and never scrolled
 * to: it is still laid out at its whole size, so a wide layout is the wide
 * layout in any window. `fit` is the width that has to fit, its own unless a
 * set of frames is to share one scale, when it is the widest of them. With
 * `pull` its corner can be taken to find the sizes between.
 */
export function SizeFrame(props: {
	name: string
	width: number
	height: number
	touch?: boolean
	fit?: number
	pull?: boolean
}): SpaElement {
	return (
		<size-frame
			class={css.class}
			data-pull={props.pull ? `` : undefined}
			style={{
				"--frame-w": props.width,
				"--frame-h": props.height,
				"--frame-fit": props.fit ?? props.width,
			}}
		>
			<small>
				<b>{props.name}</b>
				{`${props.width} by ${props.height}`}
			</small>
			<frame-room>
				<frame-glass
					style={{
						width: `calc(${props.width} * var(--rpx))`,
						height: `calc(${props.height} * var(--rpx))`,
					}}
				>
					<DiscWorkbench touch={props.touch ?? false} />
				</frame-glass>
			</frame-room>
		</size-frame>
	)
}
