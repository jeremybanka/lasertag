import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=desktop--desk&viewMode=story&globals=skyShows:off;grain:off`

async function open(page: Page, width: number): Promise<void> {
	await page.setViewportSize({ width, height: 800 })
	await page.goto(STORY)
	await page.locator(`desk-glass`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	// The place arrives with a little motion. Wait until its rows are still.
	await page.locator(`desk-row`).first().hover({ trial: true })
}

/** A column of the first place: mail, its attachments, its senders. */
function column(page: Page, index: number): Locator {
	return page.locator(`desk-column[data-space="0"][data-column="${index}"]`)
}

/** The names of the first place's columns, which stand in its header when it is folded. */
function names(page: Page): Locator {
	return page.locator(`desk-space[data-space="0"] > header > nav > button`)
}

/** Nothing on the desk is reached by scrolling sideways. */
async function runsOver(page: Page): Promise<boolean> {
	return page.evaluate(() => {
		const columns = document.querySelector(
			`desk-space[data-space="0"] > desk-columns`,
		)
		return (
			document.documentElement.scrollWidth > window.innerWidth ||
			(columns !== null && columns.scrollWidth > columns.clientWidth + 1)
		)
	})
}

for (const width of [390, 600, 900]) {
	test(`a ${width} pixel window folds to the column the cursor is in`, async ({
		page,
	}) => {
		await open(page, width)
		await expect(column(page, 0)).toBeVisible()
		await expect(column(page, 1)).toBeHidden()
		await expect(column(page, 2)).toBeHidden()
		const box = await column(page, 0).boundingBox()
		expect(box?.width).toBeGreaterThanOrEqual(Math.min(290, width - 100))
		expect(await runsOver(page)).toBe(false)
		// Every column is named at the top, and the one in view is marked.
		await expect(names(page)).toHaveCount(3)
		await expect(names(page).nth(0)).toHaveAttribute(`aria-current`, `true`)
		// What a message is about is never squeezed away to make room.
		const about = column(page, 0).locator(`desk-row > span`).first()
		expect((await about.boundingBox())?.width).toBeGreaterThan(60)
		// The place and the keys share the bar, neither on the other. A phone
		// has icons there and nothing else: the place is named at the top.
		const phone = width < 656
		if (phone) {
			await expect(page.locator(`status-place`)).toBeHidden()
			await expect(page.locator(`status-acts button`)).toHaveCount(4)
		} else {
			const place = await page.locator(`status-place`).boundingBox()
			const keysBox = await page.locator(`status-keys`).boundingBox()
			expect((place?.x ?? 0) + (place?.width ?? 0)).toBeLessThanOrEqual(
				keysBox?.x ?? 0,
			)
		}
		const keys = await page
			.locator(`desk-world kbd`)
			.evaluateAll(
				(all) => all.filter((key) => key.getClientRects().length > 0).length,
			)
		expect(keys > 0).toBe(!phone)
	})
}

test(`a phone zooms, and opens the command line, by its buttons`, async ({
	page,
}) => {
	await open(page, 390)
	const world = page.locator(`desk-world`)
	await page.getByRole(`button`, { name: `zoom`, exact: true }).click()
	await expect(world).toHaveAttribute(`data-zoom`, `out`)
	// The rows are faint while they are far away, and whole again on the way in.
	const strength = (): Promise<string> =>
		page
			.locator(`desk-space[data-space="0"] > desk-columns`)
			.evaluate((columns) => getComputedStyle(columns).opacity)
	expect(Number(await strength())).toBeLessThan(0.3)
	await page.getByRole(`button`, { name: `zoom`, exact: true }).click()
	await expect(world).toHaveAttribute(`data-zoom`, `in`)
	expect(await strength()).toBe(`1`)
	await page.getByRole(`button`, { name: `say`, exact: true }).click()
	await expect(page.getByLabel(`Command`, { exact: true })).toBeFocused()
})

test(`a 1440 pixel window has every column, wide enough to read`, async ({
	page,
}) => {
	await open(page, 1440)
	for (const index of [0, 1, 2]) {
		await expect(column(page, index)).toBeVisible()
		const box = await column(page, index).boundingBox()
		expect(box?.width).toBeGreaterThanOrEqual(290)
	}
	expect(await runsOver(page)).toBe(false)
	await expect(names(page).first()).toBeHidden()
})

test(`the keys turn a folded place to the next column and back`, async ({
	page,
}) => {
	await open(page, 600)
	await page.keyboard.press(`d`)
	await page.keyboard.press(`d`)
	await expect(column(page, 2)).toBeVisible()
	await expect(column(page, 0)).toBeHidden()
	await expect(names(page).nth(2)).toHaveAttribute(`aria-current`, `true`)
	await page.keyboard.press(`a`)
	await page.keyboard.press(`a`)
	await expect(column(page, 0)).toBeVisible()
	await expect(column(page, 2)).toBeHidden()
})

test(`so does a press on a column's name`, async ({ page }) => {
	await open(page, 600)
	await names(page).nth(1).click()
	await expect(column(page, 1)).toBeVisible()
	await expect(column(page, 0)).toBeHidden()
	const box = await column(page, 1).boundingBox()
	expect(box?.width).toBeGreaterThanOrEqual(290)
})
