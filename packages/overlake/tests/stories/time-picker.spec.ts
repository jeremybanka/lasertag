import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=controls--time-entry&viewMode=story`

test.use({ viewport: { width: 480, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`time-picker`).first().waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
})

/** The slab of the nth picker on the page. */
function field(page: Page, index: number): Locator {
	return page.locator(`time-picker picker-field > button`).nth(index)
}

/** One wheel of the page that is open. */
function wheel(page: Page, label: string): Locator {
	return page.locator(`time-picker[data-open] ol[aria-label="${label}"]`)
}

/** What the wheel's middle item shows. */
function figure(page: Page, label: string): Locator {
	return wheel(page, label).locator(`li[data-slot="0"] > b`)
}

function openPages(page: Page): Locator {
	return page.locator(`time-picker[data-open]`)
}

test(`a 12-hour field opens three wheels on the time it shows`, async ({
	page,
}) => {
	await expect(field(page, 0)).toHaveText(`6:45 AM`)
	await field(page, 0).click()
	await expect(openPages(page)).toHaveCount(1)
	await expect(figure(page, `Hour`)).toHaveText(`6`)
	await expect(figure(page, `Minute`)).toHaveText(`45`)
	await expect(figure(page, `Half of the day`)).toHaveText(`AM`)
	await expect(wheel(page, `Hour`)).toBeFocused()
})

test(`the minutes go around, AM turns to PM and stops there, and Enter keeps it`, async ({
	page,
}) => {
	await field(page, 0).click()
	await page.keyboard.press(`ArrowRight`)
	await expect(wheel(page, `Minute`)).toBeFocused()
	for (let turn = 0; turn < 20; turn++) await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Minute`)).toHaveText(`05`)

	await page.keyboard.press(`ArrowRight`)
	await expect(wheel(page, `Half of the day`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Half of the day`)).toHaveText(`PM`)
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Half of the day`)).toHaveText(`PM`)

	await page.keyboard.press(`Enter`)
	await expect(openPages(page)).toHaveCount(0)
	await expect(field(page, 0)).toHaveText(`6:05 PM`)
	await expect(field(page, 0)).toBeFocused()
})

test(`a 24-hour field has two wheels, and the cross keeps nothing`, async ({
	page,
}) => {
	await expect(field(page, 1)).toHaveText(`18:30`)
	await field(page, 1).click()
	await expect(figure(page, `Hour`)).toHaveText(`18`)
	await expect(wheel(page, `Half of the day`)).toHaveCount(0)
	for (let turn = 0; turn < 7; turn++) await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Hour`)).toHaveText(`01`)
	await page
		.locator(`time-picker[data-open] footer [aria-label="cancel"]`)
		.click()
	await expect(openPages(page)).toHaveCount(0)
	await expect(field(page, 1)).toHaveText(`18:30`)

	await field(page, 1).click()
	for (let turn = 0; turn < 7; turn++) await page.keyboard.press(`ArrowDown`)
	await page
		.locator(`time-picker[data-open] footer [aria-label="done"]`)
		.click()
	await expect(field(page, 1)).toHaveText(`01:30`)
	await expect(field(page, 0)).toHaveText(`6:45 AM`)
})

test(`a disabled field does not open`, async ({ page }) => {
	await expect(field(page, 2)).toBeDisabled()
})
