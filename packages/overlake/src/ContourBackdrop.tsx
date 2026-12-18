import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import css from "./ContourBackdrop.module.css"
import type { Box, Land, LandOptions } from "./contours.ts"
import { landPaths, surveyLand } from "./contours.ts"

const SVG = `http://www.w3.org/2000/svg`

/** How high the hill under the pointer stands, and how much of the way there it goes each frame. */
const RISE = 0.34
const EASE = 0.14

/**
 * The contours of land that is nowhere, as texture for flat ground.
 * Experimental. The same `seed` is always the same land.
 *
 * The land levels off around type, so the lines bend round the words rather
 * than run under them: it finds them by `clear`, a selector looked for
 * beside it, `[data-clear]` unless given.
 *
 * `form` is `lines`, `bands` (flat steps of tint, like cut paper) or `ticks`
 * (hachures). `relief` says where there is land at all, from 0 to 1 at each
 * share of the screen; `reliefToward("corner")` raises it only toward the
 * far edges, which suits a screen with type on one side. With `hill` the
 * land rises under the pointer, and stays level under the type.
 *
 * `scale` is the width of one hill in pixels, and `strength` how far the
 * lines go from the page toward the ink. Keep it clear of a window: land
 * right beside one competes with it.
 *
 * It fills its nearest positioned ancestor, so give the content over it
 * `position: relative`.
 */
export function ContourBackdrop(
	props: ForwardableProps<
		Partial<Omit<LandOptions, `index` | `style`>> & {
			form?: `bands` | `lines` | `ticks`
			clear?: string
			hill?: boolean
			strength?: number
		}
	>,
): SpaElement {
	const form = props.form ?? `lines`
	const levels = props.levels ?? (form === `bands` ? 14 : 18)
	let picture: SVGSVGElement | null = null
	let sizes: ResizeObserver | null = null
	let land: Land | null = null
	let frame = 0
	const aim = { x: 0, y: 0, rise: 0 }
	const now = { x: 0, y: 0, rise: 0 }

	const draw = () => {
		if (!picture || !land) return
		const radius = picture.clientHeight * 0.14
		const paths = landPaths(land, { ...now, radius })
		while (picture.childElementCount > paths.length) picture.lastChild?.remove()
		while (picture.childElementCount < paths.length) {
			picture.append(document.createElementNS(SVG, `path`))
		}
		paths.forEach(({ path }, index) => {
			picture?.children[index]?.setAttribute(`d`, path)
		})
	}

	const survey = () => {
		// The screen it fills, which a wrapper with no box of its own is not.
		const backdrop = picture?.parentElement
		const screen =
			backdrop instanceof HTMLElement
				? (backdrop.offsetParent ?? backdrop.parentElement)
				: null
		if (!picture || !screen) return
		const bounds = picture.getBoundingClientRect()
		if (bounds.width < 1 || bounds.height < 1) return
		const type = screen.querySelectorAll(props.clear ?? `[data-clear]`)
		const clear = [...type].map((element): Box => {
			// What the type fills, rather than the box it was given.
			const range = document.createRange()
			range.selectNodeContents(element)
			const { left, top, right, bottom } = range.getBoundingClientRect()
			return {
				left: left - bounds.left,
				top: top - bounds.top,
				right: right - bounds.left,
				bottom: bottom - bounds.top,
			}
		})
		land = surveyLand(
			bounds.width,
			bounds.height,
			{
				seed: props.seed ?? 1,
				scale: props.scale ?? (form === `bands` ? 460 : 330),
				levels,
				style: form,
				relief: props.relief,
			},
			clear,
		)
		draw()
	}

	const climb = () => {
		frame = 0
		now.x += (aim.x - now.x) * EASE
		now.y += (aim.y - now.y) * EASE
		now.rise += (aim.rise - now.rise) * EASE * 0.6
		const left =
			Math.abs(aim.x - now.x) +
			Math.abs(aim.y - now.y) +
			Math.abs(aim.rise - now.rise) * 500
		draw()
		if (left > 0.5) frame = requestAnimationFrame(climb)
	}
	const follow = (event: PointerEvent) => {
		if (!picture) return
		const { left, top, width, height } = picture.getBoundingClientRect()
		aim.x = event.clientX - left
		aim.y = event.clientY - top
		const over = aim.x >= 0 && aim.y >= 0 && aim.x <= width && aim.y <= height
		aim.rise = over ? RISE : 0
		if (over && now.rise < 0.01) {
			now.x = aim.x
			now.y = aim.y
		}
		if (over || now.rise > 0.01) frame ||= requestAnimationFrame(climb)
	}

	onMount(() => {
		if (!picture) return
		sizes = new ResizeObserver(survey)
		sizes.observe(picture)
		survey()
		// The type settles once its font is in, and the land clears round it.
		void document.fonts.ready.then(survey)
		const still = matchMedia(`(prefers-reduced-motion: reduce)`).matches
		if (props.hill && !still) addEventListener(`pointermove`, follow)
	})
	onCleanup(() => {
		sizes?.disconnect()
		cancelAnimationFrame(frame)
		removeEventListener(`pointermove`, follow)
		picture = null
	})

	return (
		<contour-backdrop
			class={css.class}
			aria-hidden="true"
			data-form={form}
			style={{
				"--contour-strength": props.strength,
				"--contour-width": props.width,
				"--contour-levels": levels,
			}}
		>
			<svg
				ref={(element) => {
					picture = element
				}}
			/>
		</contour-backdrop>
	)
}
