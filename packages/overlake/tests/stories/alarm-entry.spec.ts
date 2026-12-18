import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=controls--alarm-entry&viewMode=story&globals=skyShows:off;grain:off`

test.use({ viewport: { width: 480, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`recurring-days-picker`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
})

function days(page: Page): Locator {
	return page.locator(`recurring-days-picker picker-field > button`)
}

function span(page: Page, index: number): Locator {
	return page.locator(`time-span-picker picker-field > button`).nth(index)
}

function daysPage(page: Page): Locator {
	return page.locator(`recurring-days-picker[data-open] [role="dialog"]`)
}

test(`the days open as check boxes, and the tick keeps the new ones`, async ({
	page,
}) => {
	await expect(days(page)).toHaveText(`weekdays`)
	await days(page).click()
	await expect(daysPage(page)).toBeVisible()
	const box = (name: string): Locator =>
		daysPage(page).getByRole(`checkbox`, { name })
	await expect(box(`monday`)).toBeChecked()
	await expect(box(`friday`)).toBeChecked()
	await expect(box(`sunday`)).toBeChecked({ checked: false })
	await expect(box(`monday`)).toBeFocused()

	await box(`friday`).click()
	await box(`sunday`).click()
	await daysPage(page).locator(`footer [aria-label="done"]`).click()
	await expect(daysPage(page)).toHaveCount(0)
	await expect(days(page)).toHaveText(`Mon, Tue, Wed, Thu, Sun`)
	await expect(days(page)).toBeFocused()
})

test(`the cross leaves the days as they were`, async ({ page }) => {
	await days(page).click()
	await daysPage(page).getByRole(`checkbox`, { name: `saturday` }).click()
	await daysPage(page).getByRole(`checkbox`, { name: `sunday` }).click()
	await page.keyboard.press(`Escape`)
	await expect(daysPage(page)).toHaveCount(0)
	await expect(days(page)).toHaveText(`weekdays`)

	await days(page).click()
	await expect(
		daysPage(page).getByRole(`checkbox`, { name: `saturday` }),
	).toBeChecked({ checked: false })
})

test(`a span without seconds has two wheels`, async ({ page }) => {
	await expect(span(page, 0)).toHaveText(`1 h 30 min`)
	await span(page, 0).click()
	const open = page.locator(`time-span-picker[data-open]`)
	await expect(open.locator(`ol[aria-label]`)).toHaveCount(2)
	await expect(open.locator(`ol[aria-label="Hours"]`)).toBeFocused()
	await page.keyboard.press(`ArrowRight`)
	for (let turn = 0; turn < 6; turn++) await page.keyboard.press(`ArrowDown`)
	await page.keyboard.press(`Enter`)
	await expect(span(page, 0)).toHaveText(`1 h 36 min`)
})

test(`a span with seconds goes around its wheels`, async ({ page }) => {
	await expect(span(page, 1)).toHaveText(`5:30`)
	await span(page, 1).click()
	const open = page.locator(`time-span-picker[data-open]`)
	await expect(open.locator(`ol[aria-label]`)).toHaveCount(3)
	await page.keyboard.press(`ArrowDown`)
	await page.keyboard.press(`ArrowRight`)
	await page.keyboard.press(`ArrowRight`)
	for (let turn = 0; turn < 35; turn++) await page.keyboard.press(`ArrowDown`)
	await page.keyboard.press(`Enter`)
	await expect(span(page, 1)).toHaveText(`1:05:05`)
})
