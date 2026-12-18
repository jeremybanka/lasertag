import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=lists--long-lists&viewMode=story`

test.use({ viewport: { width: 480, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`long-list`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
})

function jumpList(page: Page): Locator {
	return page.locator(`long-list[data-jump-open] jump-list`)
}
function letter(page: Page, label: string): Locator {
	return page.locator(`jump-list button[data-label="${label}"]`)
}
function header(page: Page, label: string): Locator {
	return page.locator(`long-list > section > button`, { hasText: label })
}

test(`a touch on a header brings out every letter, and the empty ones are grey`, async ({
	page,
}) => {
	await expect(jumpList(page)).toHaveCount(0)
	await header(page, `k`).click()
	await expect(jumpList(page)).toHaveCount(1)
	await expect(jumpList(page)).toHaveAttribute(`data-form`, `grid`)
	await expect(jumpList(page).locator(`button`)).toHaveCount(27)
	await expect(letter(page, `k`)).toBeFocused()
	await expect(letter(page, `a`)).toHaveAttribute(`aria-disabled`, `false`)
	await expect(letter(page, `b`)).toHaveAttribute(`aria-disabled`, `true`)
	await expect(letter(page, `#`)).toHaveAttribute(`aria-disabled`, `true`)
})

test(`a letter goes to its group, and the arrows walk the grid`, async ({
	page,
}) => {
	await header(page, `a`).click()
	await expect(letter(page, `a`)).toBeFocused()
	// Down a row of four, from a to e, though nothing is filed under e.
	await page.keyboard.press(`ArrowDown`)
	await expect(letter(page, `e`)).toBeFocused()
	await page.keyboard.press(`Enter`)
	await expect(jumpList(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)
	await expect(jumpList(page)).toHaveCount(0)
	await expect(header(page, `a`)).toBeFocused()

	await header(page, `a`).click()
	await letter(page, `s`).click()
	await expect(jumpList(page)).toHaveCount(0)
	await expect(header(page, `s`)).toBeFocused()
})

test(`every row of the jump list is on the screen at once`, async ({
	page,
}) => {
	await header(page, `a`).click()
	await expect(letter(page, `a`)).toBeFocused()
	const fits = await jumpList(page).evaluate((list) => {
		const screen = list.getBoundingClientRect()
		return [...list.querySelectorAll(`button`)].every((button) => {
			const box = button.getBoundingClientRect()
			return box.top >= screen.top && box.bottom <= screen.bottom
		})
	})
	expect(fits).toBe(true)
	expect(
		await jumpList(page).evaluate(
			(list) => list.scrollHeight <= list.clientHeight,
		),
	).toBe(true)
})

test(`a pinned header is only its square, with no band behind it`, async ({
	page,
}) => {
	const pinned = header(page, `a`)
	const row = page.locator(`long-list list-row`).first()
	const [head, wide] = await Promise.all([
		pinned.boundingBox(),
		row.boundingBox(),
	])
	if (head === null || wide === null) throw new Error(`no list`)
	expect(head.width).toBeLessThan(wide.width / 2)
	expect(
		await pinned.evaluate((button) => getComputedStyle(button).backgroundColor),
	).toBe(`rgba(0, 0, 0, 0)`)
})
