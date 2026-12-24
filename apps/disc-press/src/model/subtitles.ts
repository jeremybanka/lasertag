/** Subtitles, read from the `.srt` that everything writes. */
import type { Cue } from "./disc.ts"

const TIMES =
	/(\d+):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/

function seconds(parts: readonly string[]): number {
	const [hours = 0, minutes = 0, whole = 0] = parts.slice(0, 3).map(Number)
	const thousandths = Number((parts[3] ?? ``).padEnd(3, `0`))
	return hours * 3600 + minutes * 60 + whole + thousandths / 1000
}

/** What it cannot read it leaves out. Marks such as `<i>` go too. */
export function readSubtitles(text: string, id: () => string): Cue[] {
	return text
		.replace(/^\uFEFF/, ``)
		.replace(/\r\n?/g, `\n`)
		.split(/\n\s*\n/)
		.flatMap((block) => {
			const lines = block.trim().split(`\n`)
			const at = lines.findIndex((line) => TIMES.test(line))
			const times = TIMES.exec(lines[at] ?? ``)
			if (times === null) return []
			const words = lines
				.slice(at + 1)
				.join(`\n`)
				.replace(/<[^>]*>|\{\\[^}]*\}/g, ``)
				.trim()
			const from = seconds(times.slice(1, 5))
			const to = seconds(times.slice(5, 9))
			return words === `` || to <= from ? [] : [{ id: id(), from, to, words }]
		})
		.sort((a, b) => a.from - b.from)
}
