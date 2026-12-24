import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onMount,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import type { CutLook } from "../src/GlassCut.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { logoAtoms, wander } from "./logo-state.ts"

/** How long each change has, in milliseconds. */
const TURN = 1000

/**
 * The overlake logo. It starts as the sigil of `overlake`, and every second
 * one of the cells that decide it turns over, so it is always a sigil and is
 * soon nobody's. For someone who asks for less motion it stays as it starts.
 */
export function OverlakeLogo(props: {
	width?: string
	look?: CutLook
}): SpaElement {
	const id = useId()
	const getLogo = useGetter(logoAtoms, id)
	const setLogo = useSetter(logoAtoms, id)
	const dispose = useDisposal()
	let turning: ReturnType<typeof setInterval> | undefined
	onMount(() => {
		const still = matchMedia(`(prefers-reduced-motion: reduce)`)
		turning = setInterval(() => {
			if (!still.matches && !document.hidden) setLogo((logo) => wander(logo))
		}, TURN)
	})
	onCleanup(() => {
		clearInterval(turning)
		dispose(logoAtoms, id)
	})
	return (
		<SigilMark
			pattern={getLogo().pattern}
			melts
			label="overlake"
			look={props.look ?? `ink`}
			width={props.width ?? `132px`}
		/>
	)
}
