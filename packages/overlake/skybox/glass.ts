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
		stretch: 0,
		drift: 0,
		freePath: 0.01 + 0.035 * seed,
		resistance: 0,
		deflection: 0,
		poolSpacing: 0,
		inlets: [] as Channel[],
		age: 0,
		// Offset and radius of the second lobe during capillary relaxation.
		dx: 0,
		dy: 0,
		lobe: 0,
		next: -1,
	}
}
type Bead = ReturnType<typeof bead>

// A channel spans two contact points on the pane. Its downstream end
// can be another channel, a moving front, or a drop that has stuck again.
type Channel = {
	x: number
	y: number
	water: number
	width: number
	contactRadius: number
	pool?: Bead
	side: boolean
	outlet: Channel | Bead
	age: number
	pinning: number
}

// The wet footprint follows the cap that passed over this section. The
// edges stay pinned as the water gets shallower, then recede as it drains.
function wetRadius(c: Channel) {
	const coverage = 1 - Math.exp((-12 * c.width) / c.contactRadius)
	return c.contactRadius * coverage * Math.exp(-1.8 * c.age * c.age)
}

function join(a: Bead, b: Bead, channels: Channel[]) {
	// Both branches now feed a single front, even if the larger drop was pinned.
	for (const branch of b.inlets) {
		branch.outlet = a
		a.inlets.push(branch)
	}
	b.inlets.length = 0
	// Spherical caps of similar contact angle have volume proportional to r³.
	let volume = a.r ** 3 + b.r ** 3
	const share = b.r ** 3 / volume
	const dx = b.x - a.x,
		dy = b.y - a.y
	// A pinned contact to one side feeds a short tributary as the front
	// pulls away. Reserve its volume until the neck has drained.
	if (
		a.speed > 0.09 &&
		b.speed === 0 &&
		Math.abs(dx) > 0.82 * a.r &&
		dy > -0.45 * a.r &&
		b.r > Math.max(0.0045, 0.39 * a.r)
	) {
		const water = 0.57 * b.r ** 3
		volume -= water
		const branch: Channel = {
			x: b.x,
			y: b.y,
			water,
			width: Math.sqrt(water / Math.hypot(dx, dy)),
			contactRadius: b.r * 0.72,
			side: true,
			outlet: a,
			age: 0,
			pinning: b.seed > 0.86 ? (b.seed - 0.86) / 0.14 : 0,
		}
		channels.push(branch)
		a.inlets.push(branch)
	} else if (b.r > a.r * 0.26 && b.r > a.lobe) {
		a.dx = dx
		a.dy = dy
		a.lobe = b.r
	}
	a.x += dx * share
	a.y += dy * share
	a.speed += (b.speed - a.speed) * share
	a.resistance *= (1 - share) ** 4
	a.drift += dx * share * 4
	a.age = Math.max(a.age, b.age)
	a.r = Math.cbrt(volume)
	b.r = 0
}

// A uniform grid keeps the contact search local even on a densely misted pane.
function contacts(aspect: number, channels: Channel[]) {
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
						const distance2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2
						const contact2 = (a.r + b.r) ** 2
						if (b.r && distance2 <= contact2) {
							if (a.r >= b.r) join(a, b, channels)
							else join(b, a, channels)
							largest = Math.max(largest, a.r, b.r)
						} else if (b.r && distance2 < contact2 * 3.2) {
							// A nearby wet patch pulls the advancing contact line sideways.
							const head = a.y > b.y ? a : b
							const below = head === a ? b : a
							if (head.speed > 0.04)
								head.drift +=
									(below.x - head.x) * Math.min(1, below.r / head.r) * 0.42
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
	let surface = randomSource(3841)
	const drops: Bead[] = []
	const channels: Channel[] = []
	const collide = contacts(aspect, channels)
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
		surface = randomSource(3841)
		drops.length = 0
		channels.length = 0
		incoming = 0
		for (let i = 0; i < 1240 * aspect; i++) land(true)
		collide(drops)
		step = -8
		while (step < 0) advance()
	}
	// Transfer some of the front's volume into a wet thread as the rear
	// contact line stretches. The new section collects every incoming branch.
	function extend(d: Bead, distance: number) {
		const crossSection = d.r ** 2 * (0.012 + 0.055 * d.speed)
		const water = crossSection * distance
		// Neighbouring patches feed the same pool until the front has
		// travelled clear of the water it just left behind.
		d.poolSpacing -= distance
		const pinning = random()
		const collect = d.poolSpacing <= 0 && pinning > 0.78
		if (collect) d.poolSpacing = d.r * (0.9 + pinning)
		const section: Channel = {
			x: d.x,
			y: d.y,
			water,
			width: Math.sqrt(crossSection),
			contactRadius: d.r * (0.74 + 0.1 * d.speed),
			side: false,
			outlet: d,
			age: 0,
			pinning: collect ? (pinning - 0.78) / 0.22 : 0,
		}
		// The foot of a side branch initially rides with the advancing cap.
		// Let it turn downhill before it adheres to the pane.
		let held = 0
		for (const inlet of d.inlets) {
			if (inlet.side && inlet.age < 0.115) d.inlets[held++] = inlet
			else inlet.outlet = section
		}
		d.inlets.length = held
		d.inlets.push(section)
		channels.push(section)
		d.r = Math.cbrt(d.r ** 3 - water)
	}

	function drain() {
		let live = 0
		// Sweep upstream so a parcel can cross at most one section per step.
		for (let i = channels.length - 1; i >= 0; i--) {
			const c = channels[i]!
			const out = c.outlet
			c.age += 1 / hz
			if (c.side) {
				const pull = Math.min(0.24, 0.058 + c.age * 0.68)
				c.x += (out.x - c.x) * pull
				c.y += (out.y - c.y) * pull
			}
			const length = Math.max(0.001, Math.hypot(c.x - out.x, c.y - out.y))
			// A deep thread transports water faster. Variations in pinning
			// collect small bulges between narrowing sections of the stream.
			const fraction = Math.min(
				0.75,
				(0.044 + c.width * 22 + 0.34 * c.age) / (hz * length),
			)
			// At a pinned spot the receding film collects into a rounded bead.
			// Intercept water from this section and its tributaries before
			// passing the remaining flux downstream. Subsequent runs can
			// sweep up the new bead just like any other drop on the pane.
			if (c.pinning > 0 && c.age > 0.075) {
				const gathered =
					c.water * c.pinning * Math.min(0.72, (c.age - 0.075) * 5.5)
				if (!c.pool && gathered > 1e-9) {
					const offset = c.contactRadius * 0.29 * Math.sin(c.pinning * 83)
					c.pool = bead(c.x + offset, c.y, Math.cbrt(gathered), c.pinning)
					drops.push(c.pool)
					c.water -= gathered
				} else if (c.pool?.r && Math.abs(c.pool.y - c.y) < c.contactRadius) {
					c.pool.r = Math.cbrt(c.pool.r ** 3 + gathered)
					c.water -= gathered
				}
			}
			const flux = c.water * fraction
			// Some water spreads over the pane as an optically thin film.
			c.water -= flux
			c.water *= 1 - (1.4 + 5 * c.age) / hz
			if ("water" in out) {
				if (out.water > 0) out.water += flux
			} else if (out.r) out.r = Math.cbrt(out.r ** 3 + flux)
			if (c.water < 4e-10) {
				if ("inlets" in out)
					out.inlets = out.inlets.filter((item) => item !== c)
				c.water = 0
				c.width = 0
			}
		}
		for (const c of channels) {
			if (!c.water) continue
			const length = Math.max(
				0.001,
				Math.hypot(c.x - c.outlet.x, c.y - c.outlet.y),
			)
			c.width = Math.sqrt(c.water / length)
			channels[live++] = c
		}
		channels.length = live
	}
	// Local defects catch the advancing edge after irregular distances.
	// Weight loads the pinned edge until it breaks free. Heavier runners
	// spend less time caught and pass over smaller defects almost unchanged.
	function slide(d: Bead, excess: number) {
		const cruise = Math.max(0, Math.min(0.83, excess * (28 + 9 * d.seed)))
		if (d.freePath <= 0 && d.resistance === 0 && excess > 0) {
			d.resistance = 0.00028 + 0.0021 * surface() ** 1.6
			d.deflection = (surface() - 0.5) * 0.56
		}
		if (d.resistance > 0 && excess > 0) {
			d.resistance = Math.max(0, d.resistance - excess / hz)
			if (d.resistance > 0) {
				const creep = 0.055 + 0.42 * cruise ** 2
				d.speed += (cruise * creep - d.speed) * 0.8
			} else {
				d.freePath = (0.015 + 0.081 * surface() ** 1.5) * (0.72 + cruise)
				d.speed = Math.min(0.98, 0.16 + cruise * 1.48)
			}
		} else {
			d.speed += (cruise - d.speed) * 0.29
		}
		const distance = d.speed / hz
		d.freePath -= distance
		const slope =
			0.17 * Math.sin(35 * d.y + 91 * d.seed) +
			0.095 * Math.sin(76 * d.y + 41 * d.seed)
		d.drift += ((slope + d.deflection) * d.speed - d.drift) * 0.54
		if (!d.resistance) d.deflection *= 0.68
		// The rear follows the leading edge with a short delay.
		d.stretch += (d.speed - d.stretch) * 0.2
		if (distance > 0.0015) extend(d, Math.hypot(distance, d.drift / hz))
		d.x += d.drift / hz
		d.y -= distance
	}

	function advance() {
		drain()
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
			const excess =
				d.r - grip * (d.speed > 0.012 || d.resistance > 0 ? 0.67 : 1)
			if (excess <= 0 && d.speed <= 0.012) {
				d.speed = 0
				d.stretch *= 0.75
				d.resistance = 0
				d.r -= 0.00019 / hz
				continue
			}
			slide(d, excess)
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
		const count = drops.length + channels.length
		if (data.length < count * 8) data = new Float32Array(count * 12)
		let offset = 0
		// Each pair of endpoints describes a tapered capsule in the water field.
		for (let i = channels.length - 1; i >= 0; i--) {
			const c = channels[i]!
			const out = c.outlet
			const width = wetRadius(c)
			const endWidth = c.side
				? width * 0.52
				: "width" in out
					? wetRadius(out)
					: out.r * 0.82
			const r = Math.max(0.0001, width, endWidth)
			data[offset++] = (c.x + out.x) * 0.5
			data[offset++] = (c.y + out.y) * 0.5
			data[offset++] = r
			data[offset++] = width / r
			// Negative values distinguish film segments and carry their age.
			data[offset++] = -1 - c.age * hz
			data[offset++] = (out.x - c.x) / r
			data[offset++] = (out.y - c.y) / r
			data[offset++] = endWidth / r
		}
		for (const d of drops) {
			if (!d.r) continue
			data[offset++] = d.x
			data[offset++] = d.y
			data[offset++] = d.r * Math.min(1, 0.24 + 12 * d.age)
			data[offset++] = d.seed
			data[offset++] = d.stretch
			data[offset++] = d.dx / d.r
			data[offset++] = d.dy / d.r
			data[offset++] = d.lobe / d.r
		}
		return data.subarray(0, offset)
	}
}
