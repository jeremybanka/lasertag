import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STILL = `skyShows:off;grain:off`

async function visit(page: Page, id: string, ready: string): Promise<void> {
	await page.goto(`/iframe.html?viewMode=story&id=${id}&globals=${STILL}`)
	await page.locator(ready).first().waitFor()
}

/** How far round the mark of a switch is, in degrees. */
const angleOf = (mark: Locator): Promise<number> =>
	mark
		.locator(`mark-turn`)
		.evaluate((element) => Number.parseFloat(getComputedStyle(element).rotate))

/** Whether anything in it is drawn differently, a while from now. */
const isMoving = async (loader: Locator): Promise<boolean> =>
	loader.evaluate(async (element) => {
		const look = (): string =>
			element.innerHTML +
			(element.querySelector(`canvas`)?.toDataURL() ?? ``) +
			getComputedStyle(element).color
		const seen = new Set<string>()
		for (let n = 0; n < 12; n++) {
			seen.add(look())
			await new Promise((done) => setTimeout(done, 100))
		}
		return seen.size > 1
	})

test.describe(`switch`, () => {
	test.beforeEach(async ({ page }) => {
		await visit(page, `controls--choice-set`, `toggle-switch`)
	})

	test(`every press turns it the same way`, async ({ page }) => {
		const field = page.locator(`toggle-switch`).nth(1)
		const input = field.getByRole(`switch`)
		const mark = field.locator(`switch-mark`)
		await expect(input).not.toBeChecked()
		expect(await angleOf(mark)).toBe(0)
		for (const angle of [45, 90, 135, 180]) {
			await field.locator(`label`).click()
			await expect.poll(() => angleOf(mark)).toBe(angle)
		}
		await expect(input).not.toBeChecked()
	})

	test(`it begins to change while it is held`, async ({ page }) => {
		const mark = page.locator(`toggle-switch`).nth(1).locator(`switch-mark`)
		const shape = (): Promise<string> =>
			mark
				.locator(`mark-block`)
				.evaluate((element) => getComputedStyle(element).clipPath)
		const before = await shape()
		await mark.hover()
		await page.mouse.down()
		await expect.poll(shape).not.toBe(before)
		await page.mouse.move(1, 1)
		await expect.poll(shape).toBe(before)
		await page.mouse.up()
		await expect(page.getByRole(`switch`).nth(1)).not.toBeChecked()
	})

	test(`the space bar turns it on`, async ({ page }) => {
		const field = page.locator(`toggle-switch`).nth(1)
		await field.getByRole(`switch`).focus()
		await page.keyboard.press(`Space`)
		await expect(field.getByRole(`switch`)).toBeChecked()
		await expect(field.locator(`b[data-when="on"]`)).toBeVisible()
	})

	test(`one that is disabled does not turn`, async ({ page }) => {
		const field = page.locator(`toggle-switch`).nth(2)
		await field.locator(`label`).click({ force: true })
		await expect(field.getByRole(`switch`)).toBeChecked()
		expect(await angleOf(field.locator(`switch-mark`))).toBe(45)
	})
})

test.describe(`loaders`, () => {
	const LOADERS = [`loading-band`, `loading-mark`, `cross-track`]

	test(`they move while loading, and are still at rest`, async ({ page }) => {
		await visit(page, `feedback--loaders`, `loading-band`)
		for (const name of LOADERS)
			expect(await isMoving(page.locator(name).first())).toBe(true)
		await expect(page.getByRole(`progressbar`)).toHaveCount(6)
		await page.getByRole(`button`, { name: `stop` }).click()
		// At rest none of them is asked for another frame.
		await expect(page.getByRole(`progressbar`)).toHaveCount(0)
		await page.waitForTimeout(4000)
		for (const name of LOADERS)
			expect(await isMoving(page.locator(name).first())).toBe(false)
		// And they go on when there is something to load again.
		await page.getByRole(`button`, { name: `refresh` }).click()
		expect(await isMoving(page.locator(`loading-mark`).first())).toBe(true)
	})

	test(`a lost connection is said, and comes back`, async ({ page }) => {
		await visit(page, `feedback--connection`, `reconnect-mark`)
		const mark = page.locator(`reconnect-mark`)
		await expect(mark).toHaveAttribute(`aria-label`, `connected`)
		await page.getByRole(`button`, { name: `disconnect` }).click()
		await expect(mark).toHaveAttribute(`aria-label`, `no connection`)
		expect(await isMoving(mark)).toBe(true)
		await page.getByRole(`button`, { name: `reconnect` }).click()
		await expect(mark).toHaveAttribute(`aria-label`, `connected`)
		await page.waitForTimeout(4500)
		expect(await isMoving(mark)).toBe(false)
	})
})

test.describe(`without motion`, () => {
	test(`loaders hold still, and say so in color`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion: `reduce` })
		await visit(page, `feedback--loaders`, `loading-band`)
		await page.waitForTimeout(2000)
		for (const name of [`loading-band`, `loading-mark`, `cross-track`])
			expect(await isMoving(page.locator(name).first())).toBe(false)
	})
})
