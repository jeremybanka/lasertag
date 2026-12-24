import type { Line } from "./LineList.tsx"
import type { Upload } from "./link.ts"
import { forgetUpload } from "./link.ts"

/** Lines for what is on its way. A press clears away one that went wrong. */
export function sending(
	uploads: readonly Upload[],
	kind: Upload[`kind`],
): Line[] {
	return uploads
		.filter((upload) => upload.kind === kind)
		.map(({ error, id, name, sent }) => ({
			id,
			words: name,
			under: error ?? `sending, ${Math.floor(sent * 100)}%`,
			tone: error === undefined ? undefined : `danger`,
			share: error === undefined ? sent : undefined,
			onPress: error === undefined ? undefined : () => forgetUpload(id),
		}))
}
