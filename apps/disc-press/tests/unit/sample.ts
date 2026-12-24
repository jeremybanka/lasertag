/** A small disc to test with: two menus, two tracks, and a group. */
import type { Disc, Item } from "../../src/model/disc.ts"
import { blankDisc } from "../../src/model/disc.ts"
import type { Footage } from "../../src/model/protocol.ts"

export const box = (x: number, y: number, width: number, height: number) => ({
	x,
	y,
	width,
	height,
})

export function footage(id: string, more: Partial<Footage> = {}): Footage {
	return {
		id,
		name: `${id}.mp4`,
		bytes: 1000,
		seconds: 100,
		aspect: 16 / 9,
		height: 1080,
		sound: true,
		state: `ready`,
		preview: 1,
		...more,
	}
}

export function sampleDisc(): Disc {
	const words = (id: string, y: number, more: Partial<Item> = {}): Item =>
		({
			id,
			kind: `words`,
			name: id,
			words: id,
			box: box(100, y, 300, 60),
			size: 40,
			weight: `regular`,
			align: `left`,
			tone: `light`,
			...more,
		}) as Item
	return {
		id: `disc1`,
		name: `A Day & a <Night>`,
		shape: `wide`,
		highlight: { look: `bar`, color: `#ffc93c` },
		menus: [
			{
				id: `main`,
				name: `main`,
				items: [
					words(`title`, 80),
					words(`play`, 300, { goal: { track: `day`, chapter: 0 } }),
					words(`more`, 400, { goal: { menu: `scenes` } }),
				],
			},
			{
				id: `scenes`,
				name: `scenes`,
				items: [
					{
						id: `noon`,
						kind: `group`,
						name: `noon`,
						goal: { track: `day`, chapter: 1 },
						items: [
							{
								id: `still`,
								kind: `footage`,
								name: `still`,
								track: `day`,
								at: 20,
								to: 24,
								box: box(100, 100, 320, 180),
							},
							words(`caption`, 290),
						],
					},
					words(`night`, 420, { goal: { track: `night`, chapter: 0 } }),
					words(`back`, 520, { goal: { menu: `main` } }),
				],
			},
		],
		tracks: [
			{
				id: `day`,
				name: `day`,
				footage: `foot1`,
				from: 5,
				to: 45,
				chapters: [
					{ id: `c1`, name: `morning`, at: 5 },
					{ id: `c2`, name: `noon`, at: 20 },
				],
				cues: [
					{ id: `cue1`, from: 2, to: 7, words: `good morning` },
					{ id: `cue2`, from: 50, to: 52, words: `past the end` },
				],
				then: `next`,
			},
			{
				id: `night`,
				name: `night`,
				footage: `foot2`,
				from: 0,
				to: 30,
				chapters: [{ id: `c3`, name: `start`, at: 0 }],
				cues: [],
				then: `menu`,
			},
		],
		look: blankDisc(``).look,
	}
}

/** The least that is an image of a disc: a block that says how long it is. */
export function sampleImage(blocks = 40): Buffer<ArrayBuffer> {
	const image = Buffer.alloc(40 * 2048)
	image[16 * 2048] = 1
	image.write(`CD001`, 16 * 2048 + 1)
	image.writeUInt32LE(blocks, 16 * 2048 + 80)
	return image
}

/** A folder as the page sends it, and how long its listing is. */
export function wrapFolder(files: Record<string, string>): {
	body: Buffer<ArrayBuffer>
	listing: number
} {
	const said = Buffer.from(
		JSON.stringify(
			Object.entries(files).map(([path, words]) => ({
				path,
				bytes: Buffer.byteLength(words),
				changed: Date.UTC(2003, 5, 1),
			})),
		),
	)
	return {
		body: Buffer.concat([said, Buffer.from(Object.values(files).join(``))]),
		listing: said.length,
	}
}
