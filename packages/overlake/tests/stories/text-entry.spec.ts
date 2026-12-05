import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=controls--text-entry&viewMode=story`

test.use({ viewport: { width: 480, height: 1200 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`text-box`).first().waitFor()
})

function box(page: Page, header: string): Locator {
	return page.locator(`text-box`, {
		has: page.getByText(header, { exact: true }),
	})
}
function to(page: Page): Locator {
	return page.locator(`auto-complete-box input`)
}
function suggestions(page: Page): Locator {
	return page.locator(`auto-complete-box[data-open] li`)
}

test(`a box says what goes in it, or what is wrong, under it`, async ({
	page,
}) => {
	await expect(box(page, `Email`).locator(`text-notes small`)).toHaveText(
		`We send the receipt here.`,
	)
	await expect(box(page, `Password`).locator(`[role="alert"]`)).toHaveText(
		`At least eight characters, please.`,
	)
})

test(`a box with a limit counts, and only while it has the focus`, async ({
	page,
}) => {
	const message = box(page, `Message`)
	const count = message.locator(`output`)
	await expect(count).toHaveText(`0/160`)
	await expect(count).toBeHidden()
	await message.locator(`textarea`).fill(`see you at six`)
	await expect(count).toHaveText(`14/160`)
	await expect(count).toBeVisible()
})

test(`a box can carry an action glyph at its end`, async ({ page }) => {
	const search = box(page, `Search`)
	await expect(search.locator(`button[aria-label="search"]`)).toHaveCount(1)
})

test(`typing brings out what matches, and a touch on one takes it`, async ({
	page,
}) => {
	await expect(suggestions(page)).toHaveCount(0)
	await to(page).fill(`l`)
	// `words` matches the beginning of any word: Lars, Lin, Lucía, and none else.
	await expect(suggestions(page)).toHaveText([
		`Lars Holm`,
		`Lin Wei`,
		`Lucía Ortiz`,
	])
	await suggestions(page).nth(1).click()
	await expect(to(page)).toHaveValue(`Lin Wei`)
	await expect(suggestions(page)).toHaveCount(0)
	await expect(to(page)).toBeFocused()
})

test(`down and up light a suggestion, Enter takes it, Escape puts them away`, async ({
	page,
}) => {
	await to(page).fill(`k`)
	await expect(suggestions(page)).toHaveText([`Kirra Jones`, `Kofi Mensah`])
	await page.keyboard.press(`ArrowDown`)
	await page.keyboard.press(`ArrowDown`)
	await expect(suggestions(page).nth(1)).toHaveAttribute(
		`aria-selected`,
		`true`,
	)
	await page.keyboard.press(`Enter`)
	await expect(to(page)).toHaveValue(`Kofi Mensah`)

	await to(page).fill(`a`)
	await expect(suggestions(page)).toHaveText([`Ana Ferreira`, `Arjun Rao`])
	await page.keyboard.press(`Escape`)
	await expect(suggestions(page)).toHaveCount(0)
	// What was typed stays what was typed.
	await expect(to(page)).toHaveValue(`a`)
})
