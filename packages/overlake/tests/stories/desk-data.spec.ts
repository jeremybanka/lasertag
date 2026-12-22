import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

/** A desk with records of its own in it: see `stories/desk/music.ts`. */
const STORY = `/iframe.html?id=desktop--another-desk&viewMode=story&globals=skyShows:off;grain:off`

test.use({ viewport: { width: 1440, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`desk-row`).first().waitFor()
})

function place(page: Page): Locator {
	return page.locator(`bar-said`)
}
function note(page: Page): Locator {
	return page.locator(`row-note[data-open]`)
}
/** The rows of a column of the first place. */
function rows(page: Page, column: number): Locator {
	return page.locator(
		`desk-column[data-space="0"][data-column="${column}"] > desk-list:not([data-ghost]) > desk-row`,
	)
}

test(`a desk shows the app's own places, records and commands`, async ({
	page,
}) => {
	await expect(page.locator(`desk-space`)).toHaveCount(2)
	await expect(place(page)).toContainText(`1 of 14`)
	// The first row has the cursor before anything is moved.
	await expect(page.locator(`desk-row[data-cursor]`)).toHaveCount(1)
	const rail = page.locator(`action-rail[data-open]`)
	await page.keyboard.press(`Tab`)
	await expect(rail).toContainText(`queue`)
	await expect(rail).not.toContainText(`delete`)
	await page.keyboard.press(`Tab`)
	// Another list has other things that can be done to it.
	await page.keyboard.press(`d`)
	await page.keyboard.press(`Tab`)
	await expect(rail).toContainText(`delete`)
	await expect(rail).not.toContainText(`queue`)
})

test(`whatever an act changes on the desk is undone, in every list`, async ({
	page,
}) => {
	await expect(rows(page, 1)).toHaveCount(5)
	await page.keyboard.press(`r`)
	await expect(note(page)).toHaveText(`queued`)
	await expect(rows(page, 1)).toHaveCount(6)
	await page.keyboard.press(`z`)
	await expect(rows(page, 1)).toHaveCount(5)
	await page.keyboard.press(`Shift+Z`)
	await expect(rows(page, 1)).toHaveCount(6)
	// The app's own command is undone in the same way.
	await page.keyboard.press(`n`)
	await expect(rows(page, 1)).toHaveCount(5)
	await page.keyboard.press(`z`)
	await expect(rows(page, 1)).toHaveCount(6)
})

test(`what is selected is acted on, wherever the cursor is`, async ({
	page,
}) => {
	await page.keyboard.press(`v`)
	await page.keyboard.press(`s`)
	await page.keyboard.press(`v`)
	await page.keyboard.press(`s`)
	await page.keyboard.press(`s`)
	await expect(place(page)).toContainText(`2 selected`)
	await page.keyboard.press(`r`)
	await expect(note(page)).toHaveText(`queued 2 rows`)
	await expect(rows(page, 1)).toHaveCount(7)
	await page.keyboard.press(`Escape`)
	await page.keyboard.press(`Escape`)
	await expect(place(page)).not.toContainText(`selected`)
})

test(`a deleted row's place is taken by the next, and undo puts it back`, async ({
	page,
}) => {
	const cursor = page.locator(`desk-row[data-cursor] > strong`)
	await page.keyboard.press(`d`)
	await page.keyboard.press(`s`)
	await expect(cursor).toHaveText(`Second Platform`)
	await page.keyboard.press(`x`)
	await expect(cursor).toHaveText(`Last Departure`)
	await expect(place(page)).toContainText(`2 of 4`)
	await page.keyboard.press(`z`)
	await expect(cursor).toHaveText(`Second Platform`)
	await expect(place(page)).toContainText(`2 of 5`)
})

test(`a command is found by name, and pinned to a figure it takes from a place`, async ({
	page,
}) => {
	// Until something is pinned to it, a figure goes to its place.
	await page.keyboard.press(`2`)
	await expect(place(page)).toContainText(`shows`)
	await page.keyboard.press(`1`)
	await expect(place(page)).toContainText(`library`)

	await page.keyboard.press(`\``)
	await page.keyboard.type(`queue`)
	const palette = page.locator(`command-palette`)
	await expect(palette.locator(`li[aria-selected="true"]`)).toContainText(
		`queue`,
	)
	await page.keyboard.press(`Control+Enter`)
	await page.keyboard.press(`2`)
	await page.keyboard.press(`Escape`)
	await expect(palette).toHaveCount(0)
	await expect(page.locator(`desk-world`)).toBeFocused()

	await expect(page.locator(`bar-hotbar button`)).toHaveCount(1)
	await page.keyboard.press(`2`)
	await expect(place(page)).toContainText(`library`)
	await expect(note(page)).toHaveText(`queued`)
	await expect(rows(page, 1)).toHaveCount(6)

	// From far away there is no row to act on, so it does nothing.
	await page.keyboard.press(`Space`)
	await expect(page.locator(`desk-world`)).toHaveAttribute(`data-zoom`, `out`)
	await page.keyboard.press(`2`)
	await page.keyboard.press(`Space`)
	await expect(rows(page, 1)).toHaveCount(6)
	await page.evaluate(() => {
		localStorage.clear()
	})
})
