export function randomSource(seed: number) {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
		return seed / 4294967296
	}
}

// Draw only depth into the ridge map. The shader supplies the light and fog.
export function ridges(width: number, height: number) {
	const random = randomSource(3543)
	const canvas = document.createElement("canvas")
	canvas.width = width
	canvas.height = height
	const c = canvas.getContext("2d")!
	const profiles = [
		[
			0.335, 0.31, 0.337, 0.255, 0.256, 0.28, 0.32, 0.29, 0.33, 0.36, 0.29,
			0.255, 0.245, 0.296, 0.32, 0.32, 0.38,
		],
		[
			0.27, 0.28, 0.245, 0.23, 0.219, 0.207, 0.221, 0.26, 0.28, 0.25, 0.23,
			0.21, 0.23, 0.235, 0.265, 0.28, 0.29,
		],
		[
			0.24, 0.22, 0.204, 0.193, 0.174, 0.18, 0.19, 0.2, 0.21, 0.203, 0.195,
			0.18, 0.193, 0.23, 0.24, 0.245, 0.25,
		],
		[
			0.2, 0.207, 0.185, 0.166, 0.157, 0.151, 0.158, 0.164, 0.176, 0.175, 0.166,
			0.15, 0.158, 0.17, 0.185, 0.2, 0.228,
		],
		[
			0.171, 0.16, 0.15, 0.13, 0.118, 0.113, 0.12, 0.135, 0.14, 0.141, 0.13,
			0.12, 0.125, 0.13, 0.14, 0.155, 0.16,
		],
	]
	for (const [layer, profile] of profiles.entries()) {
		const heights = new Float32Array(width)
		// A continuous ridge with a rough scree edge at every scale.
		for (let i = 0; i < width; i++) {
			const x = (i / width) * (profile.length - 1)
			const k = Math.floor(x)
			heights[i] = profile[k]! + (profile[k + 1]! - profile[k]!) * (x - k)
		}
		for (let period = height * 0.105; period > 1; period *= 0.51) {
			let a = random() - 0.5
			let b = random() - 0.5
			for (let i = 0; i < width; i++) {
				if (i > 0 && i % period < 1) {
					a = b
					b = random() - 0.5
				}
				heights[i]! +=
					((a + ((b - a) * (i % period)) / period) *
						0.32 *
						Math.pow(period / height, 0.83)) /
					(1 + layer * 0.7)
			}
		}
		c.fillStyle = "rgb(" + (30 + layer * 55) + " 0 0)"
		c.beginPath()
		c.moveTo(0, height)
		for (let i = 0; i < width; i++) c.lineTo(i, height * (1 - heights[i]!))
		c.lineTo(width, height * (1 - heights[width - 1]!))
		c.lineTo(width, height)
		c.fill()
		if (layer < 2) continue
		// Broken whorls let the sky show through even on the closest ridge.
		for (let x = 0; x < width; x += 0.55 + random() * layer * 0.5) {
			const y = height * (1 - heights[Math.floor(x)]!)
			const h =
				height *
				(0.004 + 0.003 * (layer - 2) ** 2) *
				(0.35 + random() ** 3 * 1.7)
			const lean = (random() - 0.5) * 0.14
			c.beginPath()
			for (const side of [-1, 1]) {
				c.moveTo(x + h * lean, y - h)
				for (let j = 1; j <= 14; j++) {
					const f = j / 14
					const mid = x + lean * h * (1 - f)
					const w = h * (0.016 + f * (0.05 + random() * 0.15))
					c.lineTo(mid + side * w, y - h * (1 - f))
					c.lineTo(mid + side * w * 0.38, y - h * (1 - f) - random() * h * 0.06)
				}
				c.lineTo(x, y + 2)
			}
			c.fill()
		}
	}
	return canvas
}
