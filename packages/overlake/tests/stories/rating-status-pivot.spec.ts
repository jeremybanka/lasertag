import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

/* cspell:ignore valuenow valuetext */

test.use({ viewport: { width: 480, height: 900 } })

async function visit(page: Page, id: string, ready: string): Promise<void> {
	await page.goto(`/iframe.html?id=${id}&viewMode=story`)
	await page.locator(ready).first().waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
}

/** The middle of the nth star of a rating, in page coordinates. */
async function star(rating: Locator, index: number): Promise<[number, number]> {
	await rating.scrollIntoViewIfNeeded()
	const box = await rating.locator(`span`).nth(index).boundingBox()
	if (box === null) throw new Error(`star ${index} is not on screen`)
	return [box.x + box.width / 2, box.y + box.height / 2]
}

test.describe(`star rating`, () => {
	test.beforeEach(async ({ page }) => {
		await visit(page, `controls--choice-set`, `star-rating`)
	})

	test(`the keys step it, and Home and End empty and fill it`, async ({
		page,
	}) => {
		const rating = page.getByRole(`slider`, { name: `Your rating` })
		await expect(rating).toHaveAttribute(`aria-valuenow`, `3`)
		await rating.focus()
		await page.keyboard.press(`ArrowRight`)
		await expect(rating).toHaveAttribute(`aria-valuenow`, `4`)
		await expect(rating).toHaveAttribute(`aria-valuetext`, `4 of 5 stars`)
		await page.keyboard.press(`End`)
		await expect(rating).toHaveAttribute(`aria-valuenow`, `5`)
		await page.keyboard.press(`ArrowRight`)
		await expect(rating).toHaveAttribute(`aria-valuenow`, `5`)
		await page.keyboard.press(`Home`)
		await expect(rating).toHaveAttribute(`aria-valuenow`, `0`)
	})

	test(`a touch sets it to that star and a drag carries it`, async ({
		page,
	}) => {
		const rating = page.getByRole(`slider`, { name: `Your rating` })
		await page.mouse.click(...(await star(rating, 1)))
		await expect(rating).toHaveAttribute(`aria-valuenow`, `2`)

		await page.mouse.move(...(await star(rating, 0)))
		await page.mouse.down()
		await page.mouse.move(...(await star(rating, 3)), { steps: 4 })
		await expect(rating).toHaveAttribute(`aria-valuenow`, `4`)
		await page.mouse.up()
	})

	test(`a half rating steps in halves`, async ({ page }) => {
		const rating = page.getByRole(`slider`, { name: `In halves` })
		await expect(rating).toHaveAttribute(`aria-valuenow`, `3.5`)
		await rating.focus()
		await page.keyboard.press(`ArrowLeft`)
		await expect(rating).toHaveAttribute(`aria-valuenow`, `3`)
	})

	test(`a read-only rating is a picture`, async ({ page }) => {
		await expect(
			page.getByRole(`img`, { name: `Average rating: 4.5 of 5 stars` }),
		).toBeVisible()
	})
})

test.describe(`status bar`, () => {
	test.beforeEach(async ({ page }) => {
		await visit(page, `feedback--status-bars`, `status-bar`)
	})

	test(`a tap brings the indicators out`, async ({ page }) => {
		const bar = page.locator(`status-bar`).first()
		await expect(bar.locator(`time`)).toHaveText(`9:41`)
		await expect(bar).not.toHaveAttribute(`data-revealed`)
		await bar.click()
		await expect(bar).toHaveAttribute(`data-revealed`)
		await expect(
			bar.getByRole(`img`, { name: `Signal: 4 of 5 bars` }),
		).toBeAttached()
		await expect(page.locator(`status-bar`).nth(1)).toHaveAttribute(
			`data-revealed`,
		)
	})

	test(`the progress indicator says what it is doing`, async ({ page }) => {
		await expect(
			page.getByRole(`progressbar`, { name: `Syncing mail…` }).first(),
		).toBeAttached()
		await expect(page.locator(`status-bar`).nth(2).locator(`small`)).toHaveText(
			`Syncing mail…`,
		)
	})

	test(`without a time it keeps its own`, async ({ page }) => {
		await expect(page.locator(`status-bar`).nth(4).locator(`time`)).toHaveText(
			/^\d{1,2}:\d{2}$/,
		)
	})
})

test.describe(`lockable pivot`, () => {
	test.beforeEach(async ({ page }) => {
		await visit(page, `navigation--lockable-pivot`, `pivot-view`)
	})

	test(`a locked pivot stays on its item`, async ({ page }) => {
		const pivot = page.locator(`pivot-view`)
		const tab = (name: string): Locator =>
			page.getByRole(`tab`, { name, exact: true, includeHidden: true })
		await page.getByRole(`switch`, { name: `Hold the pivot here` }).check()
		await expect(pivot).toHaveAttribute(`data-locked`)
		await expect(tab(`other`)).toBeDisabled()
		await expect(tab(`other`)).not.toBeVisible()
		await tab(`lock`).focus()
		await page.keyboard.press(`ArrowRight`)
		await expect(tab(`lock`)).toHaveAttribute(`aria-selected`, `true`)

		await page.getByRole(`switch`, { name: `Hold the pivot here` }).uncheck()
		await expect(pivot).not.toHaveAttribute(`data-locked`)
		await tab(`other`).click()
		await expect(tab(`other`)).toHaveAttribute(`aria-selected`, `true`)
	})
})
