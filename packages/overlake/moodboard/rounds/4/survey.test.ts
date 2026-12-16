import assert from "node:assert/strict"
import { test } from "node:test"
import { chromium } from "@playwright/test"
import { decode, GRID } from "./uuid.ts"
import type { Saved } from "../../store.ts"

await test("round four exports, variable fonts and votes", async (t) => {
	const browser = await chromium.launch({
		...(process.env.CHROMIUM_PATH
			? { executablePath: process.env.CHROMIUM_PATH }
			: {}),
		args: ["--enable-unsafe-swiftshader"],
	})
	t.after(() => browser.close())
	const page = await browser.newPage({
		reducedMotion: "reduce",
		viewport: { width: 1100, height: 820 },
	})
	const errors: Error[] = []
	page.on("pageerror", (error) => errors.push(error))
	page.setDefaultTimeout(10000)
	const writes: Saved[] = []
	await page.route("**/verdicts/*", (route) => {
		const request = route.request()
		assert.ok(request.url().endsWith("/verdicts/4"))
		if (request.method() === "POST")
			writes.push(request.postDataJSON() as Saved)
		return route.fulfill({ json: {} })
	})
	const base = process.env.MOODBOARD_URL ?? "http://localhost:6010/"
	await page.goto(base + "?round=4&card=key")
	const field = page.getByLabel("UUID", { exact: true })
	await field.fill("bad")
	assert.equal(await page.locator(".actions a").getAttribute("href"), null)
	await page.locator(".actions button").first().click()
	const next = await field.inputValue()
	const range = page.locator("#knobs input").first()
	for (const radius of ["0.25", "0.49", "0.68"]) {
		await range.fill(radius)
		for (const id of [
			next,
			"00000000-0000-0000-0000-000000000000",
			"ffffffff-ffff-ffff-ffff-ffffffffffff",
			"019b20ce-71ce-7a38-8c37-1c7c4d6b0469",
			"019b20ce-71ce-7a38-8c37-1c7c4d6b04be",
		]) {
			await field.fill(id)
			assert.equal(
				await page.locator(".reading").getAttribute("data-decoded"),
				id,
			)
			// Read only the pixels of the exported standalone SVG. No seed or DOM metadata.
			const pixels = await page
				.locator(".actions a")
				.evaluate(async (link, side) => {
					const image = new Image()
					image.src = (link as HTMLAnchorElement).href
					await image.decode()
					const canvas = document.createElement("canvas")
					canvas.width = canvas.height = image.naturalWidth
					const ctx = canvas.getContext("2d")!
					ctx.drawImage(image, 0, 0)
					const data = ctx.getImageData(0, 0, canvas.width, canvas.width).data
					const scale = canvas.width / side
					return Array.from({ length: side * side }, (_, i) => {
						const x = Math.floor(((i % side) + 0.5) * scale)
						const y = Math.floor((Math.floor(i / side) + 0.5) * scale)
						return data[(y * canvas.width + x) * 4 + 3]! > 127
					})
				}, GRID)
			assert.equal(
				decode((x, y) => pixels[x + GRID * y]!),
				id,
			)
		}
	}
	const saved = await page.locator(".actions a").getAttribute("href")
	const id = await field.inputValue()
	await field.fill(next)
	await page.locator(".actions input").setInputFiles({
		name: "plain.svg",
		mimeType: "image/svg+xml",
		buffer: Buffer.from(decodeURIComponent(saved!.split(",")[1]!)),
	})
	await page.getByText("128 bits recovered from the file").waitFor()
	assert.equal(await field.inputValue(), id)
	await field.press("Enter")
	await page.keyboard.press("Enter")
	await page.locator("#note").fill("same proof")
	await page.keyboard.press("Enter")
	const sent = page.waitForRequest(
		(r) =>
			r.method() === "POST" &&
			r.postDataJSON().answers?.key?.verdict === "like",
	)
	await page.keyboard.press("v")
	await sent
	await page.locator('[data-card="twins"].study').waitFor()
	assert.equal(writes.at(-1)?.answers.key?.note, "same proof")
	assert.equal(writes.at(-1)?.answers.key?.settings.knobs.radius, 0.68)
	await page.goto(base + "?round=4&card=sinko")
	const word = page.getByLabel("Specimen text")
	await word.fill("")
	await word.pressSequentially("overlake")
	assert.equal(
		await page.locator(".type-list>div>div").last().textContent(),
		"overlake",
	)
	await word.press("Enter")
	await page.evaluate(() => document.fonts.ready)
	assert.ok(
		await page.evaluate(() =>
			["Grid", "Melt"].every((s) =>
				Array.from(document.fonts).some(
					(f) =>
						f.family === "Sinko" + s &&
						f.status === "loaded" &&
						f.weight === "200 800",
				),
			),
		),
	)
	await range.fill("200")
	const thin = await page.locator(".type-list").screenshot()
	await range.fill("800")
	assert.ok(!thin.equals(await page.locator(".type-list").screenshot()))
	await page.setViewportSize({ width: 390, height: 844 })
	assert.equal(await page.locator("#ticks li").count(), 18)
	for (const item of await page.locator("#ticks li").all())
		await item.evaluate((el) => (el as HTMLElement).click())
	await page.locator(".departure").waitFor()
	assert.deepEqual(errors, [])
})
