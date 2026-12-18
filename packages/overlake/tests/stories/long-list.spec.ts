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
	return page.locator(`long-list picker-page[data-open] > picker-sheet`)
}
function letter(page: Page, label: string): Locator {
	return page.locator(`jump-letters button[data-label="${label}"]`)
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
	await expect(jumpList(page).locator(`jump-letters button`)).toHaveCount(27)
	await expect(letter(page, `k`)).toBeFocused()
	await expect(letter(page, `a`)).toHaveAttribute(`aria-disabled`, `false`)
	await expect(letter(page, `b`)).toHaveAttribute(`aria-disabled`, `true`)
	await expect(letter(page, `#`)).toHaveAttribute(`aria-disabled`, `true`)
	// The group it came from is marked, and no other.
	await expect(letter(page, `k`)).toHaveAttribute(`aria-current`, `true`)
	await expect(
		jumpList(page).locator(`button[aria-current="true"]`),
	).toHaveCount(1)
})

test(`a letter goes to its group, and the arrows walk the grid`, async ({
	page,
}) => {
	await header(page, `a`).click()
	await expect(letter(page, `a`)).toBeFocused()
	// Down a row of five, from a to f, though nothing is filed under f.
	await page.keyboard.press(`ArrowDown`)
	await expect(letter(page, `f`)).toBeFocused()
	await page.keyboard.press(`Enter`)
	await expect(jumpList(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)
	await expect(jumpList(page)).toHaveCount(0)
	await expect(header(page, `a`)).toBeFocused()

	await header(page, `a`).click()
	await letter(page, `s`).click()
	await expect(jumpList(page)).toHaveCount(0)
	await expect(header(page, `s`)).toBeFocused()

	// The keys take a letter too: from s up a row and back two, to l.
	await header(page, `s`).click()
	await expect(letter(page, `s`)).toBeFocused()
	await page.keyboard.press(`ArrowUp`)
	await page.keyboard.press(`ArrowLeft`)
	await page.keyboard.press(`ArrowLeft`)
	await expect(letter(page, `l`)).toBeFocused()
	await page.keyboard.press(`Enter`)
	await expect(jumpList(page)).toHaveCount(0)
	await expect(header(page, `l`)).toBeFocused()
})

test(`a touch beside the jump list puts it away, and so does its cross`, async ({
	page,
}) => {
	for (const leave of [
		() => page.mouse.click(240, 20),
		() => jumpList(page).locator(`footer button`).click(),
	]) {
		await header(page, `a`).click()
		await expect(letter(page, `a`)).toBeFocused()
		await leave()
		await expect(jumpList(page)).toHaveCount(0)
		await expect(header(page, `a`)).toBeFocused()
	}
})

for (const height of [900, 560]) {
	test(`every letter is in view at once in a window ${height} pixels tall`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height })
		await header(page, `a`).click()
		await expect(letter(page, `a`)).toBeFocused()
		const main = jumpList(page).locator(`main`)
		expect(
			await main.evaluate((list) => list.scrollHeight <= list.clientHeight),
		).toBe(true)
		// The page stays in view over it.
		await expect
			.poll(async () => (await jumpList(page).boundingBox())?.y ?? 0)
			.toBeGreaterThanOrEqual(height * 0.19)
	})
}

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
