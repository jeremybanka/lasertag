/// <reference types="node" />

import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"

import { chromium } from "@playwright/test"

import { skyPalette } from "../src/sky.ts"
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
	assert.deepEqual(errors, [])
})
