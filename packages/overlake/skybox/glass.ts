export function randomSource(seed: number) {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
		return seed / 4294967296
	}
}

type Particle = { x: number; y: number; r: number; seed: number }

function fall(time: number, seed: number) {
	const phase = time * (0.37 + seed * 0.36) + seed * 93
	// Surface tension pins the bead between slides.
	const slide = Math.min(1, (phase % 1) * 1.8)
	return 0.102 * (Math.floor(phase) + 0.5 - 0.5 * Math.cos(Math.PI * slide))
}

function path(y: number, seed: number) {
	return (
		0.008 * Math.sin(y * 17 + seed * 8) + 0.002 * Math.sin(y * 39 + seed * 3)
	)
}

export function particles(aspect: number, wet: boolean) {
	const random = randomSource(743)
	const count = Math.min(5200, Math.round(aspect * (wet ? 1240 : 1750)))
	const beads: Particle[] = []
	for (let i = 0; i < count; i++) {
		const x = random() * aspect,
			y = random(),
			seed = random()
		const r = wet
			? 0.0016 +
				0.005 * random() ** 2 +
				(0.004 + 0.034 * y ** 2.6) * random() ** 10
			: 0.00097 + 0.00252 * random() ** 2 + 0.012 * random() ** 38
		if (
			wet &&
			beads.some(
				(b) =>
					Math.abs(x - b.x) < r + b.r &&
					Math.hypot(x - b.x, y - b.y) < (r + b.r) * 1.065,
			)
		)
			continue
		beads.push({ x, y, r, seed })
	}

	// Precompute which beads each moving drop sweeps up. Their positions
	// stay fixed on the pane as they slowly gather again in its wake.
	const runs = wet ? beads.filter((b) => b.r > 0.013 && b.seed > 0.843) : []
	const still = beads
		.filter((b) => !runs.includes(b))
		.map((b) => ({
			...b,
			nearby: runs.filter(
				(run) =>
					Math.abs(b.x - run.x - path(b.y, run.seed)) <
					run.r * 0.86 + b.r * 0.55,
			),
		}))
	const data = new Float32Array(beads.length * 4)
	const heights = new Map<Particle, number>()
	return (time: number) => {
		let offset = 0
		function emit(x: number, y: number, r: number, seed: number) {
			data[offset++] = x
			data[offset++] = y
			data[offset++] = r
			data[offset++] = seed
		}
		for (const run of runs) {
			const y = 1.08 - ((1.08 - run.y + fall(time, run.seed)) % 1.16)
			heights.set(run, y)
		}
		for (const b of still) {
			let { x, y, r, seed } = b
			if (wet) {
				for (const run of b.nearby) {
					const diff = y - heights.get(run)!
					const behind = (diff + run.r + 1.16) % 1.16
					const emergence = Math.max(
						0,
						Math.min(1, (behind - 0.05) / (0.2 + 0.35 * seed)),
					)
					r *= Math.min(emergence, Math.max(0, (1.16 - behind) / b.r))
				}
			} else {
				const speed = 0.03 + r * 11 + seed * 0.061
				y = 1.04 - ((1.04 - y + time * speed) % 1.08)
				x +=
					time * speed * 0.42 +
					0.042 * Math.sin(time * 1.32 + y * 4) +
					0.013 * Math.sin(time * (1.4 + seed) + seed * 82)
				x = ((x + 0.04 + aspect + 0.08) % (aspect + 0.08)) - 0.04
			}
			if (r > 0.0003) emit(x, y, r, seed)
		}
		for (const [run, y] of heights)
			emit(run.x + path(y, run.seed), y, run.r, run.seed)
		return data.subarray(0, offset)
	}
}
