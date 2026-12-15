import { randomSource } from "./landscape.ts"

// Dendrites grow inwards from the cold edges. Bake their soft bloom once.
export function ice(width: number, height: number) {
	const canvas = document.createElement("canvas")
	canvas.width = width
	canvas.height = height
	const c = canvas.getContext("2d")!
	const random = randomSource(2003)
	function fern(
		x: number,
		y: number,
		angle: number,
		length: number,
		level: number,
	) {
		const steps = level === 2 ? 26 : level === 1 ? 12 : 4
		const curl = (random() - 0.5) * 1.25
		const stride = length / steps
		for (let i = 0; i < steps; i++) {
			angle += curl / steps + 0.058 * (random() - 0.5)
			c.beginPath()
			c.moveTo(x, y)
			x += Math.cos(angle) * stride
			y += Math.sin(angle) * stride
			c.lineTo(x, y)
			c.lineWidth = Math.max(0.45, length * 0.018 * (1 - i / steps))
			c.strokeStyle = "rgba(255,0,0," + (0.27 + random() * 0.67) + ")"
			c.stroke()
			if (level > 0 && i % 2 === 0) {
				for (const sign of [-1, 1]) {
					fern(
						x,
						y,
						angle + sign * (0.41 + random() * 0.69),
						length * (1 - i / steps) * (0.22 + random() * 0.52),
						level - 1,
					)
				}
			}
		}
	}
	for (let i = 0; i < 116; i++) {
		const side = i % 4
		const f = random()
		const length =
			(0.027 + 0.195 * random() ** 2) *
			Math.min(height, width * 1.4) *
			(0.33 + Math.abs(f - 0.5) * 1.5)
		fern(
			side === 0 ? 0 : side === 2 ? width : f * width,
			side === 1 ? 0 : side === 3 ? height : f * height,
			(side * Math.PI) / 2 + (random() - 0.5) * 1.7,
			length,
			2,
		)
	}
	c.globalCompositeOperation = "lighter"
	c.filter = "blur(" + Math.max(3, height * 0.009) + "px)"
	c.drawImage(canvas, 0, 0)
	c.filter = "none"
	c.globalCompositeOperation = "destination-over"
	c.fillStyle = "black"
	c.fillRect(0, 0, width, height)
	return canvas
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
	const count = Math.min(5200, Math.round(aspect * (wet ? 1520 : 1750)))
	const beads: Particle[] = []
	for (let i = 0; i < count; i++) {
		const x = random() * aspect,
			y = random(),
			seed = random()
		const r = wet
			? 0.0013 + 0.0048 * random() ** 3 + 0.025 * random() ** 34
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
	const runs = wet ? beads.filter((b) => b.r > 0.014 && b.seed > 0.66) : []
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
