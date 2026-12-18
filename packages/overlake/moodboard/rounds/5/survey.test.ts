import assert from "node:assert/strict"
import { test } from "node:test"
import { chromium } from "@playwright/test"
import type { Saved } from "../../store.ts"

await test("round five glass, composition and recorded choices", async (t) => {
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
		assert.ok(request.url().endsWith("/verdicts/5"))
		if (request.method() === "POST")
			writes.push(request.postDataJSON() as Saved)
		return route.fulfill({ json: {} })
	})
	const base = process.env.MOODBOARD_URL ?? "http://localhost:6010/"
	await page.goto(base + "?round=5&card=sound-polish")
	const card = (id: string) =>
		page.locator('.fifth[data-card="' + id + '"]').waitFor()
	await card("sound-polish")
	assert.equal(await page.locator("#ticks li").count(), 12)
	const mask = () =>
		page.locator(".relief").evaluate((el) => getComputedStyle(el).maskImage)
	const first = await mask()
	assert.ok(first.startsWith("url("))
	await page.getByLabel("Next record").click()
	assert.notEqual(await mask(), first)
	const range = page.locator("#knobs input").first()
	await range.fill("0.33")
	await page.keyboard.press("Enter")
	await page.locator("#note").fill("compare the edge")
	await page.keyboard.press("Enter")
	const sent = page.waitForRequest(
		(r) =>
			r.method() === "POST" &&
			r.postDataJSON().answers?.["sound-polish"]?.verdict === "like",
	)
	await page.keyboard.press("v")
	await sent
	await card("sound-burn")
	const answer = writes.at(-1)?.answers["sound-polish"]
	assert.equal(answer?.note, "compare the edge")
	assert.equal(answer?.settings.knobs.tone, 0.33)
	assert.equal(answer?.settings.text, "1")
	const mode = () =>
		page.locator(".relief").evaluate((el) => getComputedStyle(el).mixBlendMode)
	assert.equal(await mode(), "color-burn")
	await page.keyboard.press("t")
	await page.keyboard.press("t")
	assert.equal(await mode(), "color-dodge")
	const go = (index: number) =>
		page
			.locator("#ticks li")
			.nth(index)
			.evaluate((el) => (el as HTMLElement).click())
	await go(3)
	await page.getByLabel("Select Drift").click()
	assert.match(
		await page.locator('.library [aria-pressed="true"]').innerText(),
		/Drift/,
	)
	const selected = await mask()
	await page.keyboard.press("w")
	assert.equal(await mask(), selected)
	await go(6)
	assert.equal(await page.locator(".joint").count(), 9)
	await go(7)
	assert.equal(await page.locator(".joint").count(), 2)
	await go(11)
	const input = page.getByLabel("Display name")
	await input.fill("")
	await input.pressSequentially("Cove")
	assert.equal(await input.inputValue(), "Cove")
	await input.press("Enter")
	assert.match(
		await input.evaluate((el) => getComputedStyle(el).fontFamily),
		/Brahmin/,
	)
	await page.setViewportSize({ width: 390, height: 844 })
	for (let i = 0; i < 12; i++) await go(i)
	await card("label")
	await page.keyboard.press("o")
	assert.equal(await page.locator("#overview li").count(), 12)
	assert.deepEqual(errors, [])
})
