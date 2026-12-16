import { ditherPath, type DitherPattern } from "../../../src/dither.ts"
import { sigilPattern, sigilSeed } from "../../../src/sigils.ts"
import { hash } from "../../../src/random.ts"

const SIDE = 13
const PITCH = 9
export const GRID = SIDE * PITCH
const MID = (GRID - 1) / 2
const BITS = 128
export const uuidForm =
	/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i

// An affine permutation modulo 2^128 keeps adjacent identifiers from
// leaving long blank stretches. It is reversible and offers no secrecy.
const multiplier = 0x9e3779b97f4a7c15f39cc0605cedc835n
const bias = 0x243f6a8885a308d313198a2e03707344n
let inverse = 1n
for (let i = 0; i < 7; i++)
	inverse = BigInt.asUintN(BITS, inverse * (2n - multiplier * inverse))
function format(value: bigint) {
	const h = BigInt.asUintN(BITS, value).toString(16).padStart(32, "0")
	return [
		h.slice(0, 8),
		h.slice(8, 12),
		h.slice(12, 16),
		h.slice(16, 20),
		h.slice(20),
	].join("-")
}

type Point = [number, number]
// Fold the 117-square grid into one octant. Alternate positions in each
// 7x7 interior leave an untouched perimeter and space between holes.
function sites(base: DitherPattern) {
	const options: Point[] = []
	for (let y = 0; y <= MID; y++)
		for (let x = y; x <= MID; x++) {
			if (!base.cells[Math.floor(y / PITCH)]![Math.floor(x / PITCH)]) continue
			const a = x % PITCH,
				b = y % PITCH
			if (a === 0 || b === 0 || a === 8 || b === 8 || (a + b) % 2) continue
			options.push([x, y])
		}
	return options
		.sort(([x, y], [u, v]) => hash(x, y, 17) - hash(u, v, 17) || y - v || x - u)
		.slice(0, BITS)
}

function orbit(x: number, y: number) {
	const points = new Set<number>()
	for (const a of [x, GRID - 1 - x])
		for (const b of [y, GRID - 1 - y]) {
			points.add(a + b * GRID)
			points.add(b + a * GRID)
		}
	return points
}

function carrier(uuid: string) {
	// The seed only picks the silhouette. No payload is thrown away.
	for (const key of [uuid, "overlake"]) {
		const base = sigilPattern({ seed: sigilSeed(key), cells: SIDE, ink: 0.55 })
		const slots = sites(base)
		if (slots.length === BITS) return { base, slots }
	}
	throw new Error("Invalid fallback silhouette")
}

export function encode(uuid: string) {
	if (!uuidForm.test(uuid))
		throw new RangeError("Expected 32 hex digits in UUID form")
	const { base, slots } = carrier(uuid.toLowerCase())
	const data = BigInt("0x" + uuid.replaceAll("-", "")) * multiplier + bias
	const holes: Point[] = []
	slots.forEach(([x, y], i) => {
		if ((data >> BigInt(i)) & 1n)
			for (const n of orbit(x, y)) holes.push([n % GRID, Math.floor(n / GRID)])
	})
	return { base, holes }
}

type Mark = ReturnType<typeof encode>

// Counter-wound holes sit inside the original rounded ink, even at their
// largest radius. The same geometry goes to glass, SVG and raster decoding.
export function cutPath(mark: Mark, radius = 0.49) {
	if (!(radius >= 0.25 && radius <= 0.68))
		throw new RangeError("Cut radius outside printable range")
	const outline = ditherPath(mark.base, { scale: PITCH })
	const circle = `a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 -${2 * radius} 0Z`
	return (
		outline +
		mark.holes
			.map(([x, y]) => `M${(x + 0.5 - radius).toFixed(3)} ${y + 0.5}${circle}`)
			.join("")
	)
}

export function svg(mark: Mark, radius: number) {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${GRID * 8}" height="${GRID * 8}" viewBox="0 0 ${GRID} ${GRID}"><path d="${cutPath(mark, radius)}"/></svg>`
}

// Sample the centers of the binary grid in a known square. Reading a fixed
// registration point per block recovers the coarse layer without a seed.
export function decode(ink: (x: number, y: number) => boolean) {
	const cells = Array.from({ length: SIDE }, (_, y) =>
		Array.from({ length: SIDE }, (_, x) => ink(x * PITCH + 4, y * PITCH)),
	)
	const slots = sites({ cells, rows: SIDE, columns: SIDE, bounded: true })
	if (slots.length !== BITS) throw new Error("Incomplete silhouette")
	let data = 0n
	for (const [i, [x, y]] of slots.entries()) {
		const value = ink(x, y)
		for (const n of orbit(x, y)) {
			if (ink(n % GRID, Math.floor(n / GRID)) !== value)
				throw new Error("Inconsistent mirrored cuts")
		}
		if (!value) data |= 1n << BigInt(i)
	}
	const id = format((data - bias) * inverse)
	const expected = carrier(id).base
	if (cells.some((row, y) => row.some((on, x) => on !== expected.cells[y]![x])))
		throw new Error("Unexpected silhouette")
	return id
}

export function readPath(path: string) {
	const scale = 7
	const canvas = document.createElement("canvas")
	canvas.width = canvas.height = GRID * scale
	const context = canvas.getContext("2d", { willReadFrequently: true })!
	context.scale(scale, scale)
	context.fill(new Path2D(path))
	const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
	return decode(
		(x, y) =>
			pixels[((y * scale + 3) * canvas.width + x * scale + 3) * 4 + 3]! > 127,
	)
}

// Decode an exported square as pixels. Keep it in an image element so no
// markup or script from the supplied file enters the document.
export async function readExport(file: File) {
	if (file.size > 500_000) throw new Error("Oversized artwork")
	const url = URL.createObjectURL(file)
	try {
		const image = new Image()
		image.src = url
		await image.decode()
		if (image.naturalWidth !== image.naturalHeight)
			throw new Error("Expected square artwork")
		const canvas = document.createElement("canvas")
		canvas.width = canvas.height = GRID * 8
		const context = canvas.getContext("2d")!
		context.drawImage(image, 0, 0, canvas.width, canvas.height)
		const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
		return decode(
			(x, y) => pixels[4 * ((y * 8 + 4) * canvas.width + x * 8 + 4) + 3]! > 127,
		)
	} finally {
		URL.revokeObjectURL(url)
	}
}
