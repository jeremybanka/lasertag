import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=controls--choice-set&viewMode=story`

test.use({ viewport: { width: 480, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`list-picker`).first().waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
})

/** The picker of sixteen ringtones, too many to unfold in place. */
function ringtone(page: Page): Locator {
	return page.locator(`list-picker[data-mode="page"]`)
}
function option(page: Page, name: string): Locator {
	return ringtone(page).locator(`picker-page li`, { hasText: name })
}

test(`a few items unfold in place, and a touch on one takes it`, async ({
	page,
}) => {
	const accent = page.locator(`list-picker:not([data-mode])`)
	await expect(accent.locator(`li[aria-selected="true"]`)).toHaveText(`cyan`)
	await accent.locator(`li`).first().click()
	await expect(accent).toHaveAttribute(`data-open`, ``)
	await accent.locator(`li`, { hasText: `lime` }).click()
	await expect(accent).not.toHaveAttribute(`data-open`, ``)
	await expect(accent.locator(`li[aria-selected="true"]`)).toHaveText(`lime`)
})

test(`many items open a sheet of their own, and a touch on one takes it`, async ({
	page,
}) => {
	const field = ringtone(page).locator(`picker-field > button`)
	await expect(field).toHaveText(`Afro Funk`)
	await field.click()
	await expect(ringtone(page)).toHaveAttribute(`data-open`, ``)
	await expect(ringtone(page).locator(`picker-page header`)).toHaveText(
		`choose ringtone`,
	)
	// The chosen one is in view and has the focus.
	await expect(option(page, `Afro Funk`)).toBeFocused()
	await option(page, `Marimba`).click()
	await expect(ringtone(page)).not.toHaveAttribute(`data-open`, ``)
	await expect(field).toHaveText(`Marimba`)
	await expect(field).toBeFocused()
})

test(`on the sheet the arrows walk the items, Enter takes one, Escape takes none`, async ({
	page,
}) => {
	const field = ringtone(page).locator(`picker-field > button`)
	await field.click()
	await expect(option(page, `Afro Funk`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await page.keyboard.press(`ArrowDown`)
	await expect(option(page, `Bubbles`)).toBeFocused()
	await page.keyboard.press(`Escape`)
	await expect(ringtone(page)).not.toHaveAttribute(`data-open`, ``)
	await expect(field).toHaveText(`Afro Funk`)

	await field.click()
	await page.keyboard.press(`End`)
	await expect(option(page, `Tidal`)).toBeFocused()
	await page.keyboard.press(`Enter`)
	await expect(field).toHaveText(`Tidal`)
})
