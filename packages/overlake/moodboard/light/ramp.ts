const probe = document.createElement(`canvas`).getContext(`2d`)

/**
 * The four-stop ramp a window turned the sky into through round six, from
 * the washes or the tile's lights and darks. These studies compare with it.
 */
export function skyRamp(
	element: Element,
	ground: string,
	tile: boolean,
): number[] {
	const style = getComputedStyle(element)
	const tokens = tile
		? [1, 2, 3, 4].map((step) => `--sky-tile-${step}`)
		: [ground, `--bg-wash-1`, `--bg-wash-2`, `--bg-wash-3`]
	return tokens.flatMap((token) => {
		if (!probe) return [0, 0, 0]
		probe.fillStyle = `#000`
		probe.fillStyle = style.getPropertyValue(token)
		probe.fillRect(0, 0, 1, 1)
		return [...probe.getImageData(0, 0, 1, 1).data]
			.slice(0, 3)
			.map((v) => v / 255)
	})
}
