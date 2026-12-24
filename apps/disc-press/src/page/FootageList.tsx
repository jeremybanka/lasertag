import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { FormButton, FormColumn, FormRow } from "overlake/desk"

import type { Disc } from "../model/disc.ts"
import { clock } from "../model/disc.ts"
import type { Footage, PressState } from "../model/protocol.ts"
import { addTrack, discSelector } from "./disc-state.ts"
import type { Line } from "./LineList.tsx"
import { LineList } from "./LineList.tsx"
import { forgetUpload, pickFootage, pressAtom, uploadsAtom } from "./link.ts"
import css from "./FootageList.module.css"

/** Everything the server was given. A press puts it on the disc. */
export function FootageList(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getPress = useGetter(pressAtom) as () => PressState | undefined
	const getUploads = useGetter(uploadsAtom)
	const said = (footage: Footage): string => {
		if (footage.state === `failed`) return footage.error ?? `could not be read`
		if (footage.state === `reading`) return `reading`
		if (footage.preview < 1)
			return `making a copy to watch, ${Math.floor(footage.preview * 100)}%`
		const on = (getDisc()?.tracks ?? []).some(
			(each) => each.footage === footage.id,
		)
		return on ? `on the disc` : `press to add`
	}
	const lines = (): Line[] => [
		...getUploads().map((upload) => ({
			id: upload.id,
			words: upload.name,
			under: upload.error ?? `sending, ${Math.floor(upload.sent * 100)}%`,
			tone: upload.error === undefined ? undefined : (`danger` as const),
			share: upload.error === undefined ? upload.sent : undefined,
			onPress:
				upload.error === undefined ? undefined : () => forgetUpload(upload.id),
		})),
		...(getPress()?.footage ?? []).map((footage) => ({
			id: footage.id,
			words: footage.name,
			under: said(footage),
			tone: footage.state === `failed` ? (`danger` as const) : undefined,
			tail: footage.state === `ready` ? clock(footage.seconds) : undefined,
			share:
				footage.state === `ready` && footage.preview < 1
					? footage.preview
					: undefined,
			onPress: footage.state === `ready` ? () => addTrack(footage) : undefined,
		})),
	]
	return (
		<footage-list class={css.class}>
			<LineList label="Footage" lines={lines()} />
			<FormColumn>
				<FormRow>
					<FormButton onClick={pickFootage}>add footage</FormButton>
				</FormRow>
			</FormColumn>
		</footage-list>
	)
}
