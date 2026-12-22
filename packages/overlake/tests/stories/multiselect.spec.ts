import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=lists--multiselect&viewMode=story`

test.use({ viewport: { width: 480, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`multiselect-list`).waitFor()
})

function list(page: Page): Locator {
	return page.locator(`multiselect-list`)
}
function row(page: Page, name: string): Locator {
	return list(page).locator(`li`, { hasText: name })
}

test(`a touch on a row's left edge checks it and brings every box out`, async ({
	page,
}) => {
	await expect(list(page)).not.toHaveAttribute(`data-selecting`, ``)
	const box = await row(page, `Sana Qureshi`).boundingBox()
	if (box === null) throw new Error(`the row has no box`)
	await page.mouse.click(box.x + 8, box.y + box.height / 2)
	await expect(list(page)).toHaveAttribute(`data-selecting`, ``)
	await expect(row(page, `Sana Qureshi`)).toHaveAttribute(`data-checked`, ``)
	await expect(page.getByText(`1 checked`)).toHaveCount(1)

	// Now a touch anywhere on a row checks it.
	await row(page, `Lin Wei`).click()
	await expect(row(page, `Lin Wei`)).toHaveAttribute(`data-checked`, ``)
	await expect(page.getByText(`2 checked`)).toHaveCount(1)

	// Unchecking the last puts the boxes away.
	await row(page, `Lin Wei`).click()
	await row(page, `Sana Qureshi`).click()
	await expect(list(page)).not.toHaveAttribute(`data-selecting`, ``)
})

test(`the select button brings the boxes out with nothing checked, and cancel puts them away`, async ({
	page,
}) => {
	await page.locator(`app-bar button[aria-label="select"]`).click()
	await expect(list(page)).toHaveAttribute(`data-selecting`, ``)
	await expect(list(page).locator(`li[data-checked]`)).toHaveCount(0)
	await page.locator(`app-bar button[aria-label="cancel"]`).click()
	await expect(list(page)).not.toHaveAttribute(`data-selecting`, ``)
})

test(`with the keys, Space checks a row and Escape puts the boxes away`, async ({
	page,
}) => {
	await row(page, `Ana Ferreira`).locator(`input`).focus()
	await page.keyboard.press(`Space`)
	await expect(row(page, `Ana Ferreira`)).toHaveAttribute(`data-checked`, ``)
	await page.keyboard.press(`Escape`)
	await expect(list(page)).not.toHaveAttribute(`data-selecting`, ``)
	await expect(list(page).locator(`li[data-checked]`)).toHaveCount(0)
})

test(`a touch on a row opens it, and delete takes the checked rows away`, async ({
	page,
}) => {
	await row(page, `Kofi Mensah`).locator(`button`).click()
	await expect(page.getByText(/^Opened Kofi Mensah/)).toHaveCount(1)

	await page.locator(`app-bar button[aria-label="select"]`).click()
	await row(page, `Sana Qureshi`).locator(`input`).check({ force: true })
	await row(page, `Lin Wei`).locator(`input`).check({ force: true })
	await page.locator(`app-bar button[aria-label="delete"]`).click()
	await expect(list(page)).not.toHaveAttribute(`data-selecting`, ``)
	await expect(list(page).locator(`li`)).toHaveCount(3)
	await expect(row(page, `Sana Qureshi`)).toHaveCount(0)
	await expect(page.getByText(`Deleted 2 messages`)).toHaveCount(1)
})
