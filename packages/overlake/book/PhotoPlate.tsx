import type { SpaElement } from "@atom.io/spa"

import { SkyPicture } from "../src/SkyPicture.tsx"
import { DUSK } from "../stories/pictures.ts"
import css from "./PhotoPlate.module.css"

/** A photograph, in the light of the page if it is `cast`, or as it was taken. */
export function PhotoPlate(props: { cast: boolean }): SpaElement {
	const alt = `Hills after sunset`
	return (
		<photo-plate class={css.class}>
			{props.cast ? (
				<SkyPicture src={DUSK} alt={alt} />
			) : (
				<img src={DUSK} alt={alt} />
			)}
		</photo-plate>
	)
}
