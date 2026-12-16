import assert from "node:assert/strict"
import { test } from "node:test"
import { chromium } from "@playwright/test"
import { sigilPattern, sigilSeed } from "../../../src/sigils.ts"
import { count, trial, variants } from "./match.ts"
import type { Saved } from "../../store.ts"

await test("matching uses identical IDs and six distinct shapes in every treatment", () => {
	for (let i = 0; i < count; i++) {
		const first = trial(i, 0)
		for (const [index, { cells, ink }] of variants.entries()) {
			const { choices, target } = trial(i, index)
			assert.equal(target, first.target)
			assert.deepEqual(new Set(choices), new Set(first.choices))
			assert.ok(choices.includes(target))
			const patterns = choices.map((n) =>
				sigilPattern({ seed: sigilSeed("sheet-" + n), cells, ink })
					.cells.flat()
					.map(Number)
					.join(""),
			)
			assert.equal(new Set(patterns).size, 6)
		}
	}
})

await test("survey interactions, votes and read-only presentations", async (t) => {
	const browser = await chromium.launch({
		...(process.env.CHROMIUM_PATH
			? { executablePath: process.env.CHROMIUM_PATH }
			: {}),
		args: ["--enable-unsafe-swiftshader"],
	})
	t.after(() => browser.close())
	const page = await browser.newPage({
		reducedMotion: "reduce",
		viewport: { width: 1080, height: 760 },
	})
	const base = process.env.MOODBOARD_URL ?? "http://localhost:6010/"
	const errors: Error[] = []
	page.on("pageerror", (error) => errors.push(error))
	page.setDefaultTimeout(7000)
	// Never write test answers into the presenter's survey.
	const writes: Saved[] = []
	await page.route("**/verdicts/*", (route) => {
		const request = route.request()
		assert.ok(request.url().endsWith("/verdicts/3"))
		if (request.method() === "POST")
			writes.push(request.postDataJSON() as Saved)
		return route.fulfill({ json: {} })
	})
	await page.goto(base + "?card=sheets")
	const hit = (selector: string) => page.locator(selector).click()
	const press = (key: string) => page.keyboard.press(key)
	const card = (id: string) =>
		page.locator(`[data-card="${id}"].study`).waitFor()
	await card("sheets")
	assert.equal(await page.locator("#ticks li").count(), 16)
	await hit('[data-item="2"]')
	const identity = () =>
		page.locator(".cuts [data-identity]").first().getAttribute("data-identity")
	assert.equal(await identity(), "sheet-14-a")
	await press("w")
	assert.equal(await identity(), "sheet-14-a")
	await press("Enter")
	await page.locator("#note").fill("same proof")
	await press("Enter")
	await press("v")
	await card("compact")
	await press("x")
	await card("sheets")
	assert.equal(await identity(), "sheet-14-a")
	assert.equal(writes.at(-1)?.answers["sheets"]?.note, "same proof")
	assert.equal(writes.at(-1)?.answers["sheets"]?.verdict, "like")
	await hit("#ticks li:nth-child(4)")
	await hit('[data-action="archive"]')
	assert.equal(await page.locator(".entries button").count(), 4)
	await hit('[data-action="undo"]')
	assert.equal(await page.locator(".entries button").count(), 5)
	await press("ArrowRight")
	await card("pinned")
	await hit('.cuts [data-item="1"]')
	assert.equal(
		await page.locator(".byline svg").getAttribute("data-identity"),
		"sheet-14-b",
	)
	await press("ArrowRight")
	await card("match-1")
	for (let i = 0; i < count; i++) {
		const id = await identity()
		await hit(`.choices button:has([data-identity="${id}"])`)
		await hit('[data-action="next"]')
	}
	assert.equal(await page.locator(".quiz p").innerText(), "5 of 5 matched")
	await press("v")
	await card("match-2")
	await hit("#ticks li:nth-child(10)")
	await card("polished")
	assert.equal(writes.at(-1)?.answers["match-1"]?.settings.knobs.correct, 5)
	const day = await identity()
	await hit(".clock button")
	assert.notEqual(await identity(), day)
	await press("g")
	assert.equal(
		await page.locator(".rim").evaluate((c) => (c as HTMLCanvasElement).width),
		389,
	)
	await page.setViewportSize({ width: 390, height: 844 })
	await hit("#ticks li:last-child")
	await card("fir-margin")
	assert.ok(await page.locator(".paper-fir").isVisible())
	await press("o")
	assert.ok(await page.locator("#overview").isVisible())
	const sent = writes.length
	for (const [round, picks, total] of [
		[1, 5, 58],
		[2, 8, 33],
	] as const) {
		await page.goto(base + "?round=" + round + "&picks")
		await page.locator("#overview li").first().waitFor()
		assert.equal(await page.locator("#overview li.like").count(), picks)
		await page.goto(base + "rounds/" + round + "/index.html")
		await page.locator("#overview li").first().waitFor()
		assert.equal(await page.locator("#overview li").count(), total)
		await press("o")
		await press("v")
		assert.equal(await page.locator("#verdict .yes").count(), 0)
	}
	assert.equal(writes.length, sent)
	assert.deepEqual(errors, [])
})
