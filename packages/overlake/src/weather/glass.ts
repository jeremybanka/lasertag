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
		// Seconds left of riding on the wet trail it landed on.
		slick: 0,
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
	/** Water gathering at a pinned spot, to bead once the film has gone. */
	held: number
	outlet: Channel | Bead
	age: number
	pinning: number
}

/**
 * The radius at which a drop is heavy enough to let go of the glass and run.
 * Every drop has the same one, give or take the few percent of the surface.
 */
export const CRITICAL = 0.0175
/**
 * Water bridges a gap this narrow, as a part of the smaller drop's radius, and
 * the two pull together.
 */
const BRIDGE = 0.35
/** A trail is this much of the drop it follows. */
const TRAIL = 0.96
/** How long the film of a trail can be seen, and takes in what lands on it. */
const WET = 0.5

// The wet footprint follows the cap that passed over this section. The
// edges stay pinned as the water gets shallower, then recede as it drains.
function wetRadius(c: Channel) {
	const coverage = 1 - Math.exp((-30 * c.width) / c.contactRadius)
	return c.contactRadius * coverage * Math.exp(-0.9 * c.age * c.age)
}

/** The trail a drop of radius `r` would touch here, if its film is still wet. */
function trailAt(channels: Channel[], x: number, y: number, r: number) {
	return channels.find((c) => {
		if (c.age > WET || !c.width) return false
		const dx = c.outlet.x - c.x,
			dy = c.outlet.y - c.y
		const along = ((x - c.x) * dx + (y - c.y) * dy) / (dx * dx + dy * dy || 1)
		const t = Math.max(0, Math.min(1, along))
		return Math.hypot(x - c.x - t * dx, y - c.y - t * dy) < wetRadius(c) + r
	})
}

/** The smaller drop, b, goes into a. Its trail, if it has one, follows. */
export function join(a: Bead, b: Bead) {
	// Both branches now feed a single front, even if the larger drop was pinned.
	for (const branch of b.inlets) {
		branch.outlet = a
		a.inlets.push(branch)
	}
	b.inlets.length = 0
	// Spherical caps of similar contact angle have volume proportional to r³.
	const volume = a.r ** 3 + b.r ** 3
	const mass = b.r ** 3 / volume
	// The middle of the new drop divides the line between the two by how much
	// glass each one covered, as the eye weighs them. The shader draws both
	// caps where they were and lets them run together into it.
	const share = b.r ** 2 / (a.r ** 2 + b.r ** 2)
	const dx = b.x - a.x,
		dy = b.y - a.y
	if (b.r > a.r * 0.18 && b.r > a.lobe) {
		a.dx = dx
		a.dy = dy
		a.lobe = b.r
	}
	a.x += dx * share
	a.y += dy * share
	a.speed += (b.speed - a.speed) * mass
	a.resistance *= (1 - mass) ** 4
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
			const reach = Math.ceil((a.r + largest) * (1 + BRIDGE) * cells)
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
						const bridge2 = (a.r + b.r + BRIDGE * Math.min(a.r, b.r)) ** 2
						if (b.r && distance2 <= bridge2) {
							if (a.r >= b.r) join(a, b)
							else join(b, a)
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
			if (seed < 0.85) drop.r = Math.min(r, CRITICAL * (0.6 + 0.4 * seed))
		} else {
			// Water joins water. A small drop goes into the trail it lands on. A
			// large one has nothing dry to hold it there, so it runs down the trail.
			const trail = trailAt(channels, x, y, r)
			if (trail && r < trail.contactRadius * 0.5) {
				trail.water += r ** 3
				return
			}
			if (trail) drop.slick = WET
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
		// Neighboring patches feed the same pool until the front has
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
			contactRadius: d.r * TRAIL,
			held: 0,
			outlet: d,
			age: 0,
			pinning: collect ? (pinning - 0.78) / 0.22 : 0,
		}
		for (const inlet of d.inlets) inlet.outlet = section
		d.inlets = [section]
		channels.push(section)
		d.r = Math.cbrt(d.r ** 3 - water)
	}

	function drain() {
		let live = 0
		const left: Channel[] = []
		// Sweep upstream so a parcel can cross at most one section per step.
		for (let i = channels.length - 1; i >= 0; i--) {
			const c = channels[i]!
			const out = c.outlet
			c.age += 1 / hz
			const length = Math.max(0.001, Math.hypot(c.x - out.x, c.y - out.y))
			// A deep thread transports water faster. Variations in pinning
			// collect small bulges between narrowing sections of the stream.
			const fraction = Math.min(
				0.75,
				(0.044 + c.width * 22 + 0.34 * c.age) / (hz * length),
			)
			// At a pinned spot the receding film leaves some water behind. It
			// beads only once the film there has gone, so a drop never stands in
			// a wet trail. A later run can sweep the bead up like any other drop.
			if (c.pinning > 0 && c.age > 0.075) {
				const gathered =
					c.water * c.pinning * Math.min(0.72, (c.age - 0.075) * 5.5)
				c.held += gathered
				c.water -= gathered
			}
			const flux = c.water * fraction
			// Some water spreads over the pane as an optically thin film.
			c.water -= flux
			c.water *= 1 - (1.4 + 5 * c.age) / hz
			if ("water" in out) {
				if (out.water > 0) out.water += flux
			} else if (out.r) out.r = Math.cbrt(out.r ** 3 + flux)
			if (c.water < 1e-11 || c.age > WET * 1.6) {
				if ("inlets" in out)
					out.inlets = out.inlets.filter((item) => item !== c)
				c.water = 0
				c.width = 0
				if (c.held > 3e-9) left.push(c)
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
		for (const c of left) {
			const r = Math.cbrt(c.held)
			// Another trail may have crossed here since. It takes the water.
			const over = trailAt(channels, c.x, c.y, r)
			if (over) over.water += c.held
			else {
				const offset = c.contactRadius * 0.29 * Math.sin(c.pinning * 83)
				drops.push(bead(c.x + offset, c.y, r, c.pinning))
			}
		}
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
			d.lobe *= 0.86
			d.dx *= 0.86
			d.dy *= 0.86
			// One weight sets any drop off. Once it runs it keeps on until it has
			// left most of that behind. Wet glass hardly holds it at all.
			const moving = d.speed > 0.012 || d.resistance > 0
			const grip = CRITICAL * (1 + 0.05 * Math.sin(d.y * 48 + d.seed * 759))
			const excess = d.r - grip * (d.slick > 0 ? 0.35 : moving ? 0.67 : 1)
			d.slick -= 1 / hz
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
			const endWidth = "width" in out ? wetRadius(out) : out.r * TRAIL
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
