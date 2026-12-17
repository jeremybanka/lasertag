/// <reference types="node" />

import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test, type TestContext } from "node:test"

import { chromium } from "@playwright/test"

import { skyPalette } from "../src/sky.ts"
import { rainfall } from "../src/weather/glass.ts"
import { scenes } from "./scene.ts"

const base = process.env.SKYBOX_URL ?? "http://localhost:5197/"

async function launch(t: TestContext) {
	const browser = await chromium.launch({
		...(process.env.CHROMIUM_PATH
			? { executablePath: process.env.CHROMIUM_PATH }
			: {}),
		args: ["--enable-unsafe-swiftshader"],
	})
	t.after(() => browser.close())
	return browser
}

await test("each Overlake palette paints a distinct sky with reduced motion", async (t) => {
	const browser = await launch(t)
	const page = await browser.newPage({
		viewport: { width: 480, height: 300 },
		reducedMotion: "reduce",
	})
	const errors: Error[] = []
	page.on("pageerror", (error) => errors.push(error))
	await page.goto(base)
	await page.getByRole("button", { name: "Play", exact: true }).waitFor()
	assert.equal(
		await page
			.locator("footer")
			.evaluate((el) => getComputedStyle(el).backgroundImage),
		"none",
	)
	await page.locator("#hide").click()
	const canvas = page.locator("canvas")
	const images = new Set<string>()
	for (const { condition, daypart } of scenes) {
		const name = skyPalette(condition, daypart)
		await page.evaluate((name) => {
			location.hash = name
		}, name)
		await page.locator('canvas[data-palette="' + name + '"]').waitFor()
		const frame = await canvas.screenshot()
		const hash = createHash("sha256").update(frame).digest("hex")
		assert.ok(!images.has(hash), name + " repeated a previous frame")
		images.add(hash)
		assert.equal(
			await canvas.evaluate((el) =>
				(el as HTMLCanvasElement).getContext("webgl2")?.getError(),
			),
			0,
			name,
		)
	}
	await page.keyboard.press("Escape")
	await page.locator("#sizes").click()
	for (const name of ["tile", "strip", "tall", "full"]) {
		await page.getByRole("button", { name, exact: true }).click()
		const rect = await canvas.boundingBox()
		assert.ok(rect && rect.width > 0 && rect.height > 0, name)
		assert.ok(rect.width <= 480 && rect.height <= 300, name)
	}
	await page.emulateMedia({ reducedMotion: "no-preference" })
	await page.getByRole("button", { name: "Pause", exact: true }).waitFor()
	await page.emulateMedia({ reducedMotion: "reduce" })
	await page.getByRole("button", { name: "Play", exact: true }).waitFor()
	await t.test("a strip reveals the same sky at the same scale", async () => {
		const comparisons = await page.evaluate(async () => {
			const modulePath = "/paint.ts"
			const { paint } = (await import(
				modulePath
			)) as typeof import("./paint.ts")
			const c = document.body.appendChild(document.createElement("canvas"))
			c.style.width = "600px"
			const painter = paint(c)!
			const gl = c.getContext("webgl2")!
			function render(
				scene: "rain-day" | "cloudy-dusk" | "snow-day" | "partly-cloudy-day",
				height: number,
				time: number,
				idle = false,
			) {
				c.style.height = height + "px"
				painter.draw(scene, time, undefined, idle)
				const pixels = new Uint8Array(600 * 100 * 4)
				gl.readPixels(
					0,
					(height - 100) / 2,
					600,
					100,
					gl.RGBA,
					gl.UNSIGNED_BYTE,
					pixels,
				)
				return pixels
			}
			function difference(a: Uint8Array, b: Uint8Array) {
				let total = 0
				for (let i = 0; i < a.length; i++) total += Math.abs(a[i]! - b[i]!)
				return total / a.length
			}
			const results = []
			for (const scene of [
				"partly-cloudy-day",
				"cloudy-dusk",
				"rain-day",
				"snow-day",
			] as const) {
				const full = render(scene, 300, 0.42)
				const strip = render(scene, 100, 0.42)
				const paused = render(scene, 100, 0.42, scene === "rain-day")
				const later = render(scene, 100, 2.15)
				results.push({
					scene,
					crop: difference(full, strip),
					still: difference(strip, paused),
					motion: difference(strip, later),
				})
			}
			painter.stop()
			c.remove()
			return results
		})
		for (const { scene, crop, still, motion } of comparisons) {
			// Film grain is tied to screen pixels, so a crop can differ by a few shades.
			assert.ok(crop < 3, scene + " crop difference " + crop)
			assert.equal(still, 0, scene + " changed while paused")
			assert.ok(motion > 2, scene + " motion difference " + motion)
		}
	})
	assert.deepEqual(errors, [])
})

await test("rain forms connected tributaries independently of the display cadence", () => {
	const draw = rainfall(1)
	const first = draw(0).slice()
	let joined = false,
		sliding = false,
		confluence = false
	for (let frame = 1; frame <= 30; frame++) {
		const data = draw(frame / 30)
		const outlets = new Set<string>()
		const inlets = new Set<string>()
		const forks = new Set<string>()
		for (let i = 0; i < data.length; i += 8) {
			const stretch = data[i + 4]!
			if (stretch < 0) {
				// Decode the ends of a channel from its midpoint and normalized
				// axis. Two inlets must feed a single continuing downstream section.
				const endpoint = (sign: number) => {
					const half = sign * data[i + 2]! * 0.5
					const x = data[i]! + half * data[i + 5]!
					const y = data[i + 1]! + half * data[i + 6]!
					return x.toFixed(5) + "," + y.toFixed(5)
				}
				const end = endpoint(1)
				inlets.add(endpoint(-1))
				if (outlets.has(end)) forks.add(end)
				outlets.add(end)
			} else {
				if (data[i + 7]! > 0.3) joined = true
				if (stretch > 0.15) sliding = true
			}
		}
		for (const fork of forks) if (inlets.has(fork)) confluence = true
	}
	assert.ok(joined, "beads merged")
	assert.ok(sliding, "drops slid")
	assert.ok(confluence, "branches joined a common channel")
	assert.deepEqual(draw(1), rainfall(1)(1))
	assert.deepEqual(draw(0), first)
})

await test("individual runners catch and then slip without a collision", () => {
	const draw = rainfall(1)
	const tracks = new Map<number, number[]>()
	for (let tick = 0; tick <= 60; tick++) {
		const data = draw(tick / 60)
		for (let i = 0; i < data.length; i += 8) {
			const seed = data[i + 3]!
			if (data[i + 4]! < 0) continue
			// Follow one bead by seed. Ignore resting beads and transient
			// second lobes, which can shift the center during a merger.
			if (data[i + 4]! < 0.02 || data[i + 7]! > 0.035) {
				tracks.delete(seed)
				continue
			}
			const path = tracks.get(seed) ?? []
			path.push(data[i + 1]!)
			tracks.set(seed, path)
			if (path.length < 5) continue
			const radius = data[i + 2]!
			const creep = path[0]! - path[3]!
			const slip = path[3]! - path[4]!
			if (creep >= 0 && creep < 0.15 * radius && slip > 0.3 * radius) return
			path.shift()
		}
	}
	assert.fail("expected a moving bead to catch for three steps and release")
})

await test("fresh streaks recede into beads that grow in place", () => {
	const draw = rainfall(1)
	const beads = new Map<number, { x: number; y: number; r: number }>()
	for (let tick = 0; tick <= 90; tick++) {
		const data = draw(tick / 60)
		const film: { x: number; y: number; r: number }[] = []
		for (let i = 0; i < data.length; i += 8) {
			const x = data[i]!,
				y = data[i + 1]!,
				r = data[i + 2]!,
				seed = data[i + 3]!,
				motion = data[i + 4]!
			if (motion < 0) {
				// The first endpoint stays on the glass as the front moves away.
				film.push({
					x: x - data[i + 5]! * r * 0.5,
					y: y - data[i + 6]! * r * 0.5,
					r: r * seed,
				})
				continue
			}
			if (motion > 0) continue
			const initial = beads.get(seed)
			if (!initial) {
				if (film.some((p) => Math.hypot(p.x - x, p.y - y) < p.r * 0.5))
					beads.set(seed, { x, y, r })
			} else if (
				x === initial.x &&
				y === initial.y &&
				// A new impact grows at most 4.2× during its initial spread.
				r > initial.r * 5 &&
				r > 0.004 &&
				!film.some((p) => Math.hypot(p.x - x, p.y - y) < p.r)
			)
				return
		}
	}
	assert.fail(
		"expected a stationary bead to grow and outlast the surrounding film",
	)
})

await test("adaptive rendering preserves the rain pane and sleeps when still", async (t) => {
	const browser = await launch(t)
	const page = await browser.newPage({
		viewport: { width: 160, height: 90 },
		deviceScaleFactor: 2,
		reducedMotion: "reduce",
	})
	await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") })
	await page.clock.pauseAt(new Date("2026-01-01T00:00:05Z"))
	await page.goto(base + "#rain-day")
	const canvas = page.locator("canvas")
	await page.evaluate(() => {
		const c = document.querySelector("canvas")!
		const gl = c.getContext("webgl2")!
		const draw = gl.drawArrays.bind(gl)
		gl.drawArrays = (mode, first, count) => {
			if (mode === gl.POINTS)
				c.dataset.frames = String(Number(c.dataset.frames ?? 0) + 1)
			draw(mode, first, count)
		}
		document.querySelector<HTMLButtonElement>("#motion")!.click()
	})
	async function count() {
		await canvas.evaluate((c) => c.setAttribute("data-frames", "0"))
		await page.clock.runFor(1000)
		return Number(await canvas.getAttribute("data-frames"))
	}
	const active = await count()
	await page.clock.fastForward(5100)
	await page.clock.runFor(100)
	const idle = await count()
	assert.equal(
		await canvas.evaluate((c) => (c as HTMLCanvasElement).width),
		320,
	)
	await page.evaluate(() => document.dispatchEvent(new Event("pointerdown")))
	const awake = await count()
	await page.evaluate(() =>
		document.querySelector<HTMLInputElement>("#save")!.click(),
	)
	const still = await count()
	t.diagnostic(JSON.stringify({ active, idle, awake, still }))
	assert.ok(active >= 29 && active <= 31)
	assert.ok(idle >= 14 && idle <= 16)
	assert.ok(awake >= 29 && awake <= 31)
	assert.equal(still, 0)
	await page.evaluate(() => {
		document.querySelector<HTMLInputElement>("#save")!.click()
		document.querySelector("canvas")!.dataset.palette = "snow-day"
	})
	await page.clock.fastForward(5100)
	await page.clock.runFor(100)
	const snow = await count()
	t.diagnostic(JSON.stringify({ snow }))
	assert.ok(snow >= 11 && snow <= 13)
	assert.equal(
		await canvas.evaluate((c) => (c as HTMLCanvasElement).width),
		240,
	)
	await page.evaluate(() => document.dispatchEvent(new Event("keydown")))
	await page.clock.runFor(100)
	assert.equal(
		await canvas.evaluate((c) => (c as HTMLCanvasElement).width),
		320,
	)
})

await test("the five Skylights designs share one weather source across visible panes", async (t) => {
	const browser = await launch(t)
	const page = await browser.newPage({
		viewport: { width: 390, height: 844 },
		reducedMotion: "reduce",
	})
	const errors: Error[] = []
	page.on("pageerror", (error) => errors.push(error))
	await page.goto(base + "designs.html")
	for (const name of ["today", "lock", "reading", "horizon", "start"]) {
		await page.getByRole("link", { name, exact: true }).click()
		const canvas = page.locator(
			'main[data-design="' + name + '"] canvas:visible',
		)
		await canvas.first().waitFor()
		assert.equal(await canvas.count(), name === "start" ? 5 : 1, name)
		await page.waitForFunction(() =>
			Array.from(
				document.querySelectorAll<HTMLCanvasElement>("main sky-window canvas"),
			).every(
				(c) =>
					!c.clientWidth ||
					(Math.abs(c.width - c.clientWidth) < 1.01 &&
						Math.abs(c.height - c.clientHeight) < 1.01 &&
						c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1)
							.data[3] === 255),
			),
		)
		const source = page.locator("canvas[data-sky-source]")
		assert.equal(await source.count(), 1)
		assert.equal(
			await source.evaluate((el) =>
				(el as HTMLCanvasElement).getContext("webgl2")?.getError(),
			),
			0,
		)
		assert.equal(await page.evaluate(() => document.body.scrollWidth), 390)
	}
	await page.locator("#weather").selectOption("rain")
	await page.locator("#time").selectOption("dusk")
	await page.locator('html[data-palette="rain-dusk"]').waitFor()
	await page.locator("#hide").click()
	await page.keyboard.press("Escape")
	await page.locator("#sky").click()
	await page.locator('canvas[data-palette="rain-dusk"]').waitFor()
	assert.deepEqual(errors, [])
})
