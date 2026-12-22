/** A number as it is typed, or a short sum: `54`, `54+12`, `720 / 3`. */
export function reckon(text: string): number | undefined {
	const parts =
		/^\s*(-?\d*\.?\d+)\s*(?:([-+*/])\s*(-?\d*\.?\d+))?\s*[a-z%]*\s*$/iu.exec(
			text,
		)
	if (parts === null) return undefined
	const first = Number(parts[1])
	const second = Number(parts[3])
	const answer =
		parts[2] === undefined
			? first
			: parts[2] === `+`
				? first + second
				: parts[2] === `-`
					? first - second
					: parts[2] === `*`
						? first * second
						: first / second
	return Number.isFinite(answer) ? answer : undefined
}
