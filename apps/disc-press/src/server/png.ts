/** A picture of a few plain boxes, as a PNG. A disc's highlights are that. */
import { crc32, deflateSync } from "node:zlib"

export type Paint = readonly [
	red: number,
	green: number,
	blue: number,
	alpha: number,
]

function chunk(type: string, data: Buffer): Buffer {
	const body = Buffer.concat([Buffer.from(type, `latin1`), data])
	const length = Buffer.alloc(4)
	length.writeUInt32BE(data.length)
	const check = Buffer.alloc(4)
	check.writeUInt32BE(crc32(body))
	return Buffer.concat([length, body, check])
}

/** Boxes of one color, on nothing. */
export function boxesPng(
	width: number,
	height: number,
	boxes: readonly { x: number; y: number; width: number; height: number }[],
	paint: Paint,
): Buffer {
	const row = width * 4 + 1
	const pixels = Buffer.alloc(row * height)
	for (const box of boxes) {
		const right = Math.min(width, box.x + box.width)
		const bottom = Math.min(height, box.y + box.height)
		for (let y = Math.max(0, box.y); y < bottom; y++)
			for (let x = Math.max(0, box.x); x < right; x++)
				pixels.set(paint, y * row + 1 + x * 4)
	}
	const header = Buffer.alloc(13)
	header.writeUInt32BE(width, 0)
	header.writeUInt32BE(height, 4)
	header.set([8, 6, 0, 0, 0], 8)
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk(`IHDR`, header),
		chunk(`IDAT`, deflateSync(pixels)),
		chunk(`IEND`, Buffer.alloc(0)),
	])
}
