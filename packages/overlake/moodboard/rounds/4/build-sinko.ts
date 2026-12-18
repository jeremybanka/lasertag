// Standalone study. Run with the original .glyphs file and a built create-font checkout.
// node build-sinko.ts path/to/Sinko.glyphs path/to/create-font [output directory]
import { readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const [, , input, checkout, target = "."] = process.argv
if (!input || !checkout)
	throw new Error("Expected a Glyphs file and create-font checkout")
const load = (name: string) =>
	import(
		pathToFileURL(
			resolve(checkout, "packages/create-font", name, "dist/index.mjs"),
		).href
	)
const { importGlyphsSource } = await load("glyphs-app")
const { createFontEditorState } = await load("states")
const { serializeVariableFont } = await load("target")
type Point = { x: number; y: number }
type Layer = { contours: Array<{ points: Point[] }> }
type Edge = [number, number, number]
type Corner = [number, number, number, number]
type Node = Point & {
	mode: "hard"
	id: string
	outgoing?: Point
	incoming?: Point
}

const imported = importGlyphsSource(readFileSync(input, "utf8"))
if (!imported.ok) throw Error(JSON.stringify(imported.errors))
const source = imported.value.source
const vectors: [number, number][] = [
	[1, 0],
	[0, -1],
	[-1, 0],
	[0, 1],
]
// Trace the boundaries of the original unit squares. At a diagonal contact
// turn right so both corners keep their own rounded terminal.
function outlines(layer: Layer) {
	const cells = new Set(
		layer.contours.map((c) => {
			const xs = c.points.map((p) => p.x),
				ys = c.points.map((p) => p.y)
			if (
				c.points.length !== 4 ||
				Math.max(...xs) - Math.min(...xs) !== 1 ||
				Math.max(...ys) - Math.min(...ys) !== 1
			)
				throw Error("Expected Sinko unit squares")
			return [Math.min(...xs), Math.min(...ys)].join()
		}),
	)
	const edges = new Map<string, Edge>()
	for (const cell of cells) {
		const [x, y] = cell.split(",").map(Number) as [number, number]
		for (const [d, [dx, dy]] of vectors.entries()) {
			if (cells.has([x - dy, y + dx].join())) continue
			const edge: Edge = [
				x + Number(d === 1 || d === 2),
				y + Number(d === 0 || d === 1),
				d,
			]
			edges.set(edge.join(), edge)
		}
	}
	const contours: Corner[][] = []
	while (edges.size) {
		const start = edges.values().next().value!
		let edge = start
		const corners: Corner[] = []
		do {
			const [x, y, d] = edge,
				[dx, dy] = vectors[d]!
			edges.delete(edge.join())
			const xx = x + dx,
				yy = y + dy
			const next = [1, 0, 3]
				.map((turn): Edge => [xx, yy, (d + turn) % 4])
				.find((q) => edges.has(q.join()) || q.join() === start.join())
			if (!next) throw Error("Open boundary")
			if (d !== next[2]) corners.push([xx, yy, d, next[2]])
			edge = next
		} while (edge.join() !== start.join())
		contours.push(corners)
	}
	return contours
}
// cspell:ignore wght elidable
const weights = [200, 400, 800] as const,
	axis = "axis:wght"
const weightNames = ["Light", "Regular", "Heavy"]
const master = (w: number) => "master:" + w
for (const rounded of [false, true]) {
	const s = structuredClone(source)
	const family = rounded ? "Sinko Melt" : "Sinko Grid"
	s.names = {
		...s.names,
		family,
		typographicFamily: family,
		fullName: family + " Regular",
		postScriptName: family.replace(" ", "") + "-Regular",
		copyright: "Copyright © 2015 by Jeremy Banka. All rights reserved.",
	}
	s.metrics = {
		...s.metrics,
		unitsPerEm: 1000,
		ascender: 750,
		descender: -250,
		winAscent: 750,
		winDescent: 250,
		xHeight: 500,
		capHeight: 600,
	}
	s.defaultMasterId = master(400)
	s.masters = weights
		.map((w) =>
			w === 400
				? { id: master(w), name: "Regular", kind: "default" }
				: {
						id: master(w),
						name: weightNames[weights.indexOf(w)],
						kind: "source",
						location: { [axis]: w },
						support: { kind: "non-intermediate" },
					},
		)
		.sort((a, b) => Number(b.kind === "default") - Number(a.kind === "default"))
	s.axes = [
		{
			id: axis,
			tag: "wght",
			name: "Weight",
			min: 200,
			default: 400,
			max: 800,
		},
	]
	s.instances = weights.map((w, i) => ({
		id: "instance:" + w,
		name: weightNames[i],
		coordinates: { [axis]: w },
		postScriptName: family.replace(" ", "") + "-" + weightNames[i],
		elidable: w === 400,
	}))
	for (const pair of s.kerning)
		pair.values = Object.fromEntries(
			weights.map((w) => [
				master(w),
				Number(Object.values(pair.values)[0]) * 100,
			]),
		)
	for (const glyph of s.glyphs) {
		const original = glyph.layers[0]
		const loops = outlines(original)
		glyph.layers = s.masters.map(({ id: masterId }: { id: string }) => {
			const w = Number(masterId.split(":")[1]) as (typeof weights)[number]
			// Offset straight edges along their normals and adjust the two corner radii in opposite directions.
			const offsets = rounded
				? { 200: -20, 400: -5, 800: 13 }
				: { 200: -20, 400: 0, 800: 12 }
			const off = offsets[w]
			const contours = loops.map((corners, i) => {
				const id = "contour:" + glyph.name + ":" + i
				const points: Node[] = []
				const put = (
					x: number,
					y: number,
					handles: Pick<Node, "incoming" | "outgoing">,
				) =>
					points.push({
						id: "point:" + id + ":" + points.length,
						x,
						y,
						mode: "hard",
						...handles,
					})
				for (const [x, y, from, to] of corners) {
					const [a, b] = vectors[from]!,
						[c, d] = vectors[to]!
					const xx = x * 100 - (b + d) * off + 26,
						yy = y * 100 + (a + c) * off
					if (!rounded) {
						put(xx, yy, {})
						continue
					}
					const outer = (to - from + 4) % 4 === 1
					const r = outer ? 34 + off : 32 - off
					const k = r * 0.55228475
					put(xx - r * a, yy - r * b, { outgoing: { x: k * a, y: k * b } })
					put(xx + r * c, yy + r * d, { incoming: { x: -k * c, y: -k * d } })
				}
				return { id, closed: true, points }
			})
			return {
				masterId,
				advanceWidth:
					original.advanceWidth * 100 + (glyph.name === "space" ? 0 : 52),
				leftSideBearing: contours.length
					? Math.min(...contours.flatMap((c) => c.points.map((p) => p.x)))
					: 0,
				contours,
			}
		})
	}
	const editor = createFontEditorState({ key: "study-" + rounded })
	editor.actions.load(s)
	const result = editor.read.compilation()
	if (!result.ok)
		throw Error("Compilation failed for " + family, { cause: result })
	const bytes = serializeVariableFont(result.font)
	console.log(family, bytes.length, source.glyphs.length)
	writeFileSync(join(target, family.replace(" ", "") + ".ttf"), bytes)
}
