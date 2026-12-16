/// <reference types="node" />

import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"

import { chromium } from "@playwright/test"

import { skyPalette } from "../src/sky.ts"
import { rainfall } from "./glass.ts"
import { scenes } from "./scene.ts"

test("each Overlake palette paints a distinct sky with reduced motion", async (t) => {
	const browser = await chromium.launch({
		...(process.env.CHROMIUM_PATH
			? { executablePath: process.env.CHROMIUM_PATH }
			: {}),
		args: ["--enable-unsafe-swiftshader"],
	})
	t.after(() => browser.close())
	const page = await browser.newPage({
		viewport: { width: 480, height: 300 },
		reducedMotion: "reduce",
	})
	const errors: Error[] = []
	page.on("pageerror", (error) => errors.push(error))
	await page.goto("http://localhost:5197/")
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
			) {
				c.style.height = height + "px"
				painter.draw(scene, time)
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
				const paused = render(scene, 100, 0.42)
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

test("rain gathers, runs and leaves a film at a consistent simulation rate", () => {
	const draw = rainfall(1)
	const first = draw(0).slice()
	let joined = false,
		sliding = false,
		film = false
	for (let frame = 1; frame <= 30; frame++) {
		const data = draw(frame / 30)
		for (let i = 0; i < data.length; i += 8) {
			const speed = data[i + 4]!
			if (speed < 0) film = true
			else {
				if (data[i + 7]! > 0.3) joined = true
				if (speed > 0.15) sliding = true
			}
		}
	}
	assert.ok(joined && sliding && film)
	assert.deepEqual(draw(1), rainfall(1)(1))
	assert.deepEqual(draw(0), first)
})
