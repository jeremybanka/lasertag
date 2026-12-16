export function randomSource(seed: number) {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
		return seed / 4294967296
	}
}

// All lengths are fractions of the height of the uncropped pane.
export function snowflakes(aspect: number) {
	const random = randomSource(743)
	const count = Math.min(5200, Math.round(aspect * 1750))
	const flakes = Array.from({ length: count }, () => ({
		x: random() * aspect,
		y: random(),
		seed: random(),
		r: 0.00097 + 0.00252 * random() ** 2 + 0.012 * random() ** 38,
	}))
	const data = new Float32Array(count * 4)
	return (time: number) => {
		let offset = 0
		for (const flake of flakes) {
			let { x, y, r, seed } = flake
			const speed = 0.03 + r * 11 + seed * 0.061
			y = 1.04 - ((1.04 - y + time * speed) % 1.08)
			x +=
				time * speed * 0.42 +
				0.042 * Math.sin(time * 1.32 + y * 4) +
				0.013 * Math.sin(time * (1.4 + seed) + seed * 82)
			data[offset++] = ((x + 0.04 + aspect + 0.08) % (aspect + 0.08)) - 0.04
			data[offset++] = y
			data[offset++] = r
			data[offset++] = seed
		}
		return data
	}
}

function bead(x: number, y: number, r: number, seed: number) {
	return {
		x,
		y,
		r,
		seed,
		speed: 0,
		drift: 0,
		travel: 0,
		age: 0,
		// Offset and radius of the second lobe during capillary relaxation.
		dx: 0,
		dy: 0,
		lobe: 0,
		next: -1,
	}
}
type Bead = ReturnType<typeof bead>

function join(a: Bead, b: Bead) {
	// Spherical caps of similar contact angle have volume proportional to r³.
	const volume = a.r ** 3 + b.r ** 3
	const share = b.r ** 3 / volume
	const dx = b.x - a.x,
		dy = b.y - a.y
	if (b.r > a.r * 0.26 && b.r > a.lobe) {
		a.dx = dx
		a.dy = dy
		a.lobe = b.r
	}
	a.x += dx * share
	a.y += dy * share
	a.speed += (b.speed - a.speed) * share
	a.drift += dx * share * 4
	a.age = Math.max(a.age, b.age)
	a.r = Math.cbrt(volume)
	b.r = 0
}

// A uniform grid keeps the contact search local even on a densely misted pane.
function contacts(aspect: number) {
	const cells = 24
	const stride = Math.ceil(aspect * cells) + 2
	const grid = new Int32Array(stride * (cells + 4))
	return (drops: Bead[]) => {
		grid.fill(-1)
		let largest = 0
		for (const [i, a] of drops.entries()) {
			if (!a.r) continue
			const x = Math.floor(a.x * cells) + 1,
				y = Math.floor(a.y * cells) + 2
			const reach = Math.ceil((a.r + largest) * cells)
			for (
				let row = Math.max(0, y - reach);
				row <= Math.min(y + reach, cells + 3) && a.r;
				row++
			) {
				for (
					let col = Math.max(0, x - reach);
					col <= Math.min(x + reach, stride - 1) && a.r;
					col++
				) {
					let j = grid[row * stride + col]!
					while (j >= 0 && a.r) {
						const b = drops[j]!
						if (
							b.r &&
							(a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= (a.r + b.r) ** 2
						) {
							if (a.r >= b.r) join(a, b)
							else join(b, a)
							largest = Math.max(largest, a.r, b.r)
						}
						j = b.next
					}
				}
			}
			if (!a.r) continue
			largest = Math.max(largest, a.r)
			a.next = grid[y * stride + x]!
			grid[y * stride + x] = i
		}
	}
}

const hz = 60
export function rainfall(aspect: number) {
	let random = randomSource(743)
	const drops: Bead[] = []
	// Record the path, including turns, until the film drains into the glass beads.
	const film: {
		x: number
		y: number
		r: number
		slant: number
		length: number
		tick: number
	}[] = []
	const collide = contacts(aspect)
	let step = 0,
		incoming = 0
	let data = new Float32Array(0)

	function land(initial: boolean) {
		const x = random() * aspect,
			y = random(),
			seed = random()
		const r =
			0.0016 +
			0.005 * random() ** 2 +
			(0.008 + 0.027 * y ** 2.2) * random() ** (initial ? 10 : 6)
		const drop = bead(x, y, r, seed)
		if (initial) {
			drop.age = 0.3
			// Start with a distribution of pinned drops and a few already in motion.
			if (seed < 0.85) drop.r = Math.min(r, 0.012 + 0.011 * seed)
		}
		drops.push(drop)
	}
	function reset() {
		random = randomSource(743)
		drops.length = 0
		film.length = 0
		incoming = 0
		for (let i = 0; i < 1240 * aspect; i++) land(true)
		collide(drops)
		step = -8
		while (step < 0) advance()
	}
	function advance() {
		incoming += (aspect * 92) / hz
		while (incoming >= 1) {
			land(false)
			incoming--
		}
		const count = drops.length
		for (let i = 0; i < count; i++) {
			const d = drops[i]!
			if (!d.r) continue
			d.age += 1 / hz
			d.lobe *= 0.81
			d.dx *= 0.81
			d.dy *= 0.81
			// The contact line resists departure more strongly than continued
			// sliding. Local changes in wetting can pin a runner again.
			const grip =
				0.014 + 0.012 * d.seed + 0.0025 * Math.sin(d.y * 48 + d.seed * 759)
			const excess = d.r - grip * (d.speed > 0.012 ? 0.67 : 1)
			if (excess <= 0 && d.speed <= 0.012) {
				d.speed = 0
				d.r -= 0.00019 / hz
				continue
			}
			const target = Math.max(0, Math.min(0.83, excess * 36))
			d.speed += (target - d.speed) * 0.14
			const distance = d.speed / hz
			d.travel += distance
			const slope =
				0.09 * Math.sin(35 * d.y + 91 * d.seed) +
				0.045 * Math.sin(76 * d.y + 41 * d.seed)
			d.drift += (slope * d.speed - d.drift) * 0.17
			if (distance > 0.0015) {
				film.push({
					x: d.x + d.drift / (2 * hz),
					y: d.y - distance * 0.5,
					r: d.r * (0.28 + 0.22 * d.speed),
					slant: d.drift / d.speed,
					length: distance,
					tick: step,
				})
			}
			d.x += d.drift / hz
			d.y -= distance
			// Lose water to the thin film and pinch off small beads behind the tail.
			d.r -= distance * (0.011 + 0.009 * d.seed)
			if (d.travel > 0.011 + 0.016 * d.seed && d.y < 0.95) {
				const r = d.r * (0.065 + 0.155 * random())
				drops.push(
					bead(
						d.x - d.drift * 0.05,
						d.y + d.r * (1.55 + 1.6 * d.speed),
						r,
						random(),
					),
				)
				d.r = Math.cbrt(d.r ** 3 - r ** 3)
				d.travel = -random() * 0.012
			}
		}
		let live = 0
		for (const d of drops) {
			if (
				d.r > 0.00072 &&
				d.y > -0.06 &&
				d.y < 1.06 &&
				d.x >= 0 &&
				d.x < aspect
			)
				drops[live++] = d
		}
		drops.length = live
		collide(drops)
		step++
	}
	reset()
	return (time: number) => {
		const target = Math.round(time * hz)
		if (target < step) reset()
		// A seek or switching into rain should never replay hours of simulation.
		step = Math.max(step, target - hz)
		while (step < target) advance()
		const expired = film.findIndex(
			(segment) => step - segment.tick <= hz * 0.55,
		)
		if (expired < 0) film.length = 0
		else if (expired > 0) film.splice(0, expired)
		const count = drops.length + film.length
		if (data.length < count * 8) data = new Float32Array(count * 12)
		let offset = 0
		for (const segment of film) {
			data[offset++] = segment.x
			data[offset++] = segment.y
			data[offset++] = segment.r
			data[offset++] = 0
			data[offset++] = -1
			data[offset++] = segment.slant
			data[offset++] = segment.length / segment.r
			data[offset++] = 1 - (step - segment.tick) / (hz * 0.55)
		}
		for (const d of drops) {
			if (!d.r) continue
			data[offset++] = d.x
			data[offset++] = d.y
			data[offset++] = d.r * Math.min(1, 0.24 + 12 * d.age)
			data[offset++] = d.seed
			data[offset++] = d.speed
			data[offset++] = d.dx / d.r
			data[offset++] = d.dy / d.r
			data[offset++] = d.lobe / d.r
		}
		return data.subarray(0, offset)
	}
}
