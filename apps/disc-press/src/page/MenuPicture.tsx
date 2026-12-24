import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	onMount,
	useGetter,
	useSetter,
} from "@atom.io/spa"
import { atom } from "atom.io"

import type { Disc, Menu } from "../model/disc.ts"
import { menuWidth, MENU_HEIGHT } from "../model/disc.ts"
import { findItem, leavesOf } from "../model/tree.ts"
import type { FrameHeight } from "./link.ts"
import css from "./MenuPicture.module.css"
import { paintMenu, readyType } from "./paint.ts"
import type { ClipReel } from "./pictures.ts"
import { arrivedAtom, clipReel, stills } from "./pictures.ts"
import { steady } from "./steady.ts"

/** Whether the typeface has come, which a canvas has to be told. */
export const typeReadyAtom = atom<boolean>({ key: `typeReady`, default: false })

/**
 * A menu, drawn as a television shows it, at whatever size it is given. The
 * page being worked on, the player and the small ones in the list are all this,
 * and so are the plates that go on the disc. With `live` its clips are on.
 */
export function MenuPicture(
	props: ForwardableProps<{
		disc: Disc
		menu: Menu
		/** The button that the remote is on. */
		lit?: string | undefined
		/** What is being written, and so is not drawn. */
		except?: string | undefined
		live?: boolean
		detail?: FrameHeight
	}>,
): SpaElement {
	const getArrived = useGetter(arrivedAtom)
	const getReady = useGetter(typeReadyAtom)
	const setReady = useSetter(typeReadyAtom)
	let canvas: HTMLCanvasElement | null = null
	let sizes: ResizeObserver | undefined
	let reel: ClipReel | undefined
	let turn = 0

	const rolls = (): boolean =>
		props.live === true &&
		!matchMedia(`(prefers-reduced-motion: reduce)`).matches &&
		leavesOf(props.menu.items).some(
			(leaf) => leaf.kind === `footage` && leaf.to !== undefined,
		)
	const paint = (): void => {
		const paper = canvas?.getContext(`2d`)
		if (!paper || paper.canvas.width === 0) return
		const pictures = reel?.pictures ?? stills(props.detail ?? 720)
		paintMenu(paper, props.disc, props.menu.items, pictures, {
			except: props.except,
			lit: findItem(props.menu.items, props.lit),
		})
	}
	const roll = (): void => {
		paint()
		turn = requestAnimationFrame(roll)
	}
	const draw = (): void => {
		if (rolls()) {
			reel ??= clipReel(props.detail ?? 720)
			if (turn === 0) roll()
			return
		}
		cancelAnimationFrame(turn)
		turn = 0
		reel?.stop()
		reel = undefined
		paint()
	}
	const fit = (): void => {
		if (canvas === null) return
		const { clientHeight, clientWidth } = canvas
		canvas.width = Math.round(clientWidth * devicePixelRatio)
		canvas.height = Math.round(clientHeight * devicePixelRatio)
		draw()
	}
	onMount(() => {
		if (canvas === null) return
		sizes = new ResizeObserver(fit)
		sizes.observe(canvas)
		if (!getReady()) void readyType().then(() => setReady(true))
	})
	onCleanup(() => {
		sizes?.disconnect()
		cancelAnimationFrame(turn)
		reel?.stop()
	})
	onCommit(
		steady(() => [
			props.disc,
			props.menu,
			props.lit,
			props.except,
			props.live,
			getArrived(),
			getReady(),
		]),
		draw,
	)
	return (
		<menu-picture
			class={css.class}
			style={{ "aspect-ratio": `${menuWidth(props.disc)} / ${MENU_HEIGHT}` }}
		>
			<canvas
				ref={(element) => {
					canvas = element
				}}
			/>
		</menu-picture>
	)
}
