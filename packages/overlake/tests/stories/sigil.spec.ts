import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const WAITING = `/iframe.html?id=skylights--sigil-arriving&viewMode=story&globals=skyShows:off;grain:off`

/** Every outline the sigil has while it is watched, in order. */
const watch = (page: Page, milliseconds: number): Promise<string[]> =>
	page.locator(`sigil-mark`).evaluate(
		(mark, long) =>
			new Promise<string[]>((resolve) => {
				const seen: string[] = []
				const until = performance.now() + long
				const look = () => {
					const now = (mark as HTMLElement).style.getPropertyValue(
						`--sigil-cut`,
					)
					if (now !== seen.at(-1)) seen.push(now)
					if (performance.now() < until) requestAnimationFrame(look)
					else resolve(seen)
				}
				look()
			}),
		milliseconds,
	)

test(`a sigil that is waiting flows in, and out again to nothing`, async ({
	page,
}) => {
	await page.goto(WAITING)
	await page.locator(`sigil-mark`).waitFor()
	const seen = await watch(page, 5700)
	const none = seen.filter((outline) => outline.includes(`M0 0Z`))
	expect(none.length).toBeGreaterThan(0)
	// It is drawn as it goes, and not in a few steps.
	expect(new Set(seen).size).toBeGreaterThan(24)
})

test(`it is whole, and holds still, for whoever asks for less motion`, async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: `reduce` })
	await page.goto(WAITING)
	await page.locator(`sigil-mark`).waitFor()
	await expect
		.poll(() => watch(page, 50).then((seen) => seen.at(-1)))
		.not.toContain(`M0 0Z`)
	expect((await watch(page, 900)).length).toBe(1)
})

test(`a new name keeps its sigil until the new one is asked for`, async ({
	page,
}) => {
	await page.goto(
		`/iframe.html?id=lists--sigil-with-alias&viewMode=story&globals=skyShows:off;grain:off`,
	)
	const sigil = page.locator(`sigil-name sigil-mark`)
	const shape = () =>
		sigil.evaluate((mark) => mark.style.getPropertyValue(`--sigil-cut`))
	await expect.poll(shape).not.toContain(`M0 0Z`)
	const before = await shape()

	await page.getByRole(`textbox`, { name: `Name` }).fill(`Ana Holm`)
	await page.getByRole(`button`, { name: `save` }).click()
	await expect(page.locator(`sigil-name`)).toContainText(`Ana Holm`)
	expect(await shape()).toBe(before)

	const offer = page.getByRole(`button`, { name: `new sigil` })
	await offer.click()
	await expect(offer).toHaveCount(0)
	await expect.poll(shape).not.toBe(before)
})

const LOGO = `/iframe.html?id=skylights--overlake-logo&viewMode=story&globals=skyShows:off;grain:off`

test(`the logo flows from one sigil to the next`, async ({ page }) => {
	await page.emulateMedia({ reducedMotion: `no-preference` })
	await page.goto(LOGO)
	await page.locator(`sigil-mark`).waitFor()
	const seen = await watch(page, 3200)
	expect(new Set(seen).size).toBeGreaterThan(24)
	expect(seen.slice(1).filter((shape) => shape.includes(`M0 0Z`)).length).toBe(
		0,
	)
})

test(`the logo stays as it starts for whoever asks for less motion`, async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: `reduce` })
	await page.goto(LOGO)
	await page.locator(`sigil-mark`).waitFor()
	await expect
		.poll(() => watch(page, 50).then((seen) => seen.at(-1)))
		.not.toContain(`M0 0Z`)
	expect((await watch(page, 2400)).length).toBe(1)
})
