import assert from "node:assert/strict"
import { test } from "node:test"
import { readSigilToken, sigilSize } from "../../src/sigil-token.ts"
import { chromium } from "@playwright/test"
import { DAYPARTS, SKY_CONDITIONS } from "../../src/sky.ts"

await test("rendered contrast and reversible adaptive signs in the portable proof", async (t) => {
	const browser = await chromium.launch({
		...(process.env.CHROMIUM_PATH
			? { executablePath: process.env.CHROMIUM_PATH }
			: {}),
		args: ["--enable-unsafe-swiftshader"],
	})
	t.after(() => browser.close())
	const page = await browser.newPage({
		viewport: { width: 990, height: 720 },
		reducedMotion: "reduce",
	})
	const errors: string[] = []
	page.on("pageerror", (e) => errors.push(String(e)))
	await page.goto(new URL("./dist/index.html#contrast", import.meta.url).href)
	await page.waitForSelector("#proof article[data-minimum]")
	const rows = await page.evaluate(
		({ weathers, parts }) => {
			const next = document.querySelector<HTMLButtonElement>("#next")!
			const weather = document.querySelector<HTMLSelectElement>("#weather")!
			const output = []
			for (const condition of weathers) {
				weather.value = condition
				for (const [i, daypart] of parts.entries()) {
					document
						.querySelectorAll<HTMLButtonElement>("#day button")
						[i]!.click()
					const worst = [21, 21, 21]
					for (let frame = 0; frame < 3; frame++) {
						if (frame) next.click()
						document
							.querySelectorAll<HTMLElement>("#proof article")
							.forEach((el, index) => {
								worst[index] = Math.min(
									worst[index]!,
									Number(el.dataset.minimum),
								)
							})
					}
					output.push({ condition, daypart, worst })
				}
			}
			return output
		},
		{ weathers: SKY_CONDITIONS, parts: DAYPARTS },
	)
	t.diagnostic(JSON.stringify(rows))
	for (const row of rows) {
		assert.ok(row.worst[1]! >= 7, JSON.stringify(row))
		assert.ok(row.worst[2]! >= 4.5, JSON.stringify(row))
	}
	const tile = page.locator("#proof article").last()
	const grainOn = await tile.getAttribute("data-minimum")
	await page.locator("#noise").uncheck()
	assert.notEqual(await tile.getAttribute("data-minimum"), grainOn)
	await page.locator('[href="#sigils"]').click()
	// Recover each payload from the actual SVG path sampled at cell centers.
	for (const [index, count] of [8, 16, 32, 64, 128].entries()) {
		await page.locator("#tokens button").nth(index).click()
		const side = sigilSize(count)
		const cells = await page.locator("#result path").evaluate((path, n) => {
			const surface = document.createElement("canvas")
			surface.width = surface.height = n * 4
			const ctx = surface.getContext("2d")!
			const scale = surface.width / 256
			ctx.scale(scale, scale)
			ctx.fill(new Path2D(path.getAttribute("d")!))
			const pixels = ctx.getImageData(0, 0, n * 4, n * 4).data
			return Array.from({ length: n }, (_, y) =>
				Array.from(
					{ length: n },
					(_, x) => pixels[((y * 4 + 2) * n * 4 + x * 4 + 2) * 4 + 3]! > 127,
				),
			)
		}, side)
		assert.equal(
			readSigilToken({ columns: side, rows: side, cells, bounded: true }),
			await page.locator("#payload").inputValue(),
		)
	}
	await page.locator("#payload").fill("00000001")
	assert.match(await page.locator("#result").innerText(), /9 × 9/)
	await page.locator("#payload").fill("1012")
	assert.match(await page.locator("#result").innerText(), /binary digits/)
	await page.setViewportSize({ width: 390, height: 844 })
	for (const tab of ["grain", "palette", "contrast", "sigils"]) {
		await page.locator('[href="#' + tab + '"]').click()
		await page.locator('section[data-view="' + tab + '"]').waitFor()
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		)
	}
	assert.deepEqual(errors, [])
})
