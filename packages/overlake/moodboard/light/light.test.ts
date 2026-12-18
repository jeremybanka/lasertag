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

await test("each pane and surface has independent trials and winners", async (t) => {
	const browser = await chromium.launch({
		...(process.env.CHROMIUM_PATH
			? { executablePath: process.env.CHROMIUM_PATH }
			: {}),
		args: ["--enable-unsafe-swiftshader"],
	})
	t.after(() => browser.close())
	const page = await browser.newPage({
		viewport: { width: 1280, height: 800 },
		reducedMotion: "reduce",
	})
	const errors: string[] = []
	page.on("pageerror", (e) => errors.push(String(e)))
	await page.goto(new URL("./dist/index.html#tune", import.meta.url).href)
	const matrix = page.locator("#matrix")
	const choose = page.locator("#choose")
	await page.waitForSelector("#choose:enabled")
	const cell = (name: string) => matrix.locator('[data-palette="' + name + '"]')
	const values = () =>
		matrix
			.locator("button")
			.evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-minimum")))
	const surface = (name: string) =>
		page.locator("#surfaces").getByText(name, { exact: true }).click()
	const compare = (name: string) =>
		page.locator("#compare").getByText(name, { exact: true }).click()
	const original = await values()
	assert.equal(original.length, 20)
	await cell("rain-day").click()
	await page.locator("#grain-value").fill("21.7")
	await page.locator("#grain").press("ArrowRight")
	assert.equal(await page.locator("#grain-value").inputValue(), "21.8")
	await page.selectOption("#blend", "multiply")
	await page.locator("#mono").check()
	await page.locator("#detail-value").fill("68.5")
	await page.locator("#veil-value").fill("26.3")
	await page.locator("#strength-value").fill("0")
	assert.equal(await cell("rain-day").getAttribute("data-minimum"), "1")
	await page.locator("#strength-value").fill("80")
	await page.locator("#note").fill("slightly softer")
	const changed = await values()
	assert.deepEqual(
		changed.flatMap((v, i) => (v === original[i] ? [] : [i])),
		[13],
	)
	await choose.click()
	await compare("library")
	assert.deepEqual(await values(), original)
	await compare("winners")
	assert.deepEqual(await values(), changed)
	await page.locator("#reset-trial").click()
	assert.deepEqual(await values(), original)
	await page.locator("#restore").click()
	assert.deepEqual(await values(), changed)
	await cell("snow-day").click()
	assert.equal(await page.locator("#note").inputValue(), "")
	await page.locator("#grain-value").fill("15")
	await choose.click()
	assert.equal(await page.locator("#count").innerText(), "2 / 20")
	await page.locator("#undo").click()
	assert.equal(await page.locator("#count").innerText(), "1 / 20")
	await cell("rain-day").click()
	await surface("paper")
	assert.equal(await page.locator("#count").innerText(), "0 / 20")
	assert.equal(await page.locator("#detail").isVisible(), false)
	await choose.click()
	await surface("quiet glass")
	assert.ok((await values()).every((r) => Number(r) >= 7))
	await surface("tile glass")
	assert.ok((await values()).every((r) => Number(r) >= 4.5))
	await surface("solid tile")
	assert.equal(await page.locator("#count").innerText(), "0 / 20")
	await page.reload()
	await page.waitForSelector("#choose:enabled")
	await cell("rain-day").click()
	assert.equal(await page.locator("#note").inputValue(), "slightly softer")
	assert.equal(await page.locator("#grain").inputValue(), "21.8")
	await page.locator("#advance").click()
	assert.equal(await page.locator("#detail").inputValue(), "68.5")
	await cell("rain-day").press("ArrowDown")
	assert.equal(await page.locator("#grain").inputValue(), "15")
	await page.locator("#bare").check()
	assert.equal(await cell("rain-day").locator(".imprint").isVisible(), false)
	const download = page.waitForEvent("download")
	await page.locator("#export").click()
	const file = await download
	const book = JSON.parse(
		await (
			await file.createReadStream()
		)
			.toArray()
			.then((buffer) => Buffer.concat(buffer).toString()),
	) as { winners: Record<string, { treatment: { note: string } }> }
	assert.deepEqual(Object.keys(book.winners), [
		"open/rain-day",
		"paper/rain-day",
	])
	assert.equal(book.winners["open/rain-day"]!.treatment.note, "slightly softer")
	for (const width of [1280, 960, 390, 320]) {
		await page.setViewportSize({ width, height: 800 })
		assert.ok(
			await matrix.evaluate(
				(m) =>
					document.documentElement.scrollWidth <= innerWidth &&
					m.getBoundingClientRect().bottom <= innerHeight,
			),
		)
	}
	assert.deepEqual(errors, [])
})
