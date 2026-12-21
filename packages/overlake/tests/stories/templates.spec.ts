import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

function story(id: string): string {
	return `/iframe.html?id=templates--${id}&viewMode=story&globals=skyShows:off;grain:off`
}

async function open(
	page: Page,
	id: string,
	width: number,
	height = 900,
): Promise<void> {
	await page.setViewportSize({ width, height })
	await page.goto(story(id))
	await page.locator(`template-frame`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	await page.locator(`template-frame`).focus()
}

/** Nothing in a template is reached by scrolling sideways. */
async function runsOver(page: Page): Promise<boolean> {
	return page.evaluate(
		() => document.documentElement.scrollWidth > window.innerWidth,
	)
}

test.describe(`signal box`, () => {
	test(`the keys move the cursor, open a request beside the log and close it`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const rows = page.locator(`signal-row`)
		await expect(rows.first()).toHaveAttribute(`data-cursor`, ``)
		await page.keyboard.press(`j`)
		await page.keyboard.press(`j`)
		await expect(rows.nth(2)).toHaveAttribute(`data-cursor`, ``)
		await page.keyboard.press(`Enter`)
		await expect(rows.nth(2)).toHaveAttribute(`aria-selected`, `true`)
		const detail = page.locator(`signal-detail`)
		await expect(detail).toBeVisible()
		// Beside the log, not over it.
		const log = await page.locator(`signal-list`).boundingBox()
		const opened = await detail.boundingBox()
		expect((opened?.x ?? 0) >= (log?.x ?? 0) + (log?.width ?? 0)).toBe(true)
		// What is open follows the cursor, as a reading pane does.
		await page.keyboard.press(`j`)
		await expect(rows.nth(3)).toHaveAttribute(`aria-selected`, `true`)
		await page.keyboard.press(`Escape`)
		await expect(detail).toHaveCount(0)
		expect(await runsOver(page)).toBe(false)
	})

	test(`in a phone's room a request takes the log's place`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 390, 844)
		await page.locator(`signal-row`).nth(1).click()
		await expect(page.locator(`signal-detail`)).toBeVisible()
		await expect(page.locator(`signal-list`)).toBeHidden()
		await page.getByRole(`button`, { name: `back to the log` }).click()
		await expect(page.locator(`signal-list`)).toBeVisible()
		expect(await runsOver(page)).toBe(false)
	})

	test(`a saved view keeps its own filters, and the log follows them`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const views = page.locator(`template-frame > header > nav > button`)
		await views.filter({ hasText: `errors` }).click()
		const codes = page.locator(`signal-row > b`)
		const count = await codes.count()
		expect(count).toBeGreaterThan(0)
		for (const code of await codes.allTextContents()) {
			expect(Number(code)).toBeGreaterThanOrEqual(500)
		}
		// A filter set in one view stays in that view.
		await page.getByRole(`button`, { name: `host: any` }).click()
		await page.getByRole(`menuitem`, { name: `api` }).click()
		for (const host of await page
			.locator(`signal-row > span[data-of="host"]`)
			.allTextContents()) {
			expect(host).toBe(`api`)
		}
		await views.filter({ hasText: `all` }).click()
		await expect(page.getByRole(`button`, { name: `host: any` })).toBeVisible()
		await views.filter({ hasText: `errors` }).click()
		await expect(page.getByRole(`button`, { name: `host: api` })).toBeVisible()
	})

	test(`a query typed in the bar narrows the log, and Escape takes it back`, async ({
		page,
	}) => {
		await open(page, `signal-box-still`, 1440)
		const rows = page.locator(`signal-row`)
		const before = await rows.count()
		await page.keyboard.press(`/`)
		const query = page.getByRole(`textbox`, { name: `query` })
		await expect(query).toBeFocused()
		await query.fill(`host:billing status:2xx`)
		const narrowed = await rows.count()
		expect(narrowed).toBeLessThan(before)
		for (const host of await page
			.locator(`signal-row > span[data-of="host"]`)
			.allTextContents()) {
			expect(host).toBe(`billing`)
		}
		await page.keyboard.press(`Escape`)
		await expect(rows).toHaveCount(before)
		await page.keyboard.press(`/`)
		await query.fill(`refunds`)
		await page.keyboard.press(`Enter`)
		await expect(query).toHaveCount(0)
		for (const path of await page
			.locator(`signal-row > span[data-of="path"]`)
			.allTextContents()) {
			expect(path).toContain(`refunds`)
		}
	})

	test(`live, what arrives while the reader is scrolled away is counted, not pushed in front of them`, async ({
		page,
	}) => {
		await open(page, `signal-box`, 1440)
		const list = page.locator(`signal-list > ol`)
		await list.evaluate((element) => {
			element.scrollTop = 600
		})
		const reading = page.locator(`signal-row`).nth(30)
		const id = await reading.getAttribute(`data-id`)
		const top = (await reading.boundingBox())?.y ?? 0
		const counted = page.locator(`signal-list > button`)
		await expect(counted).toBeVisible({ timeout: 8000 })
		await expect(counted).toHaveText(/new request/)
		// The row being read has not moved.
		const still = page.locator(`signal-row[data-id="${id}"]`)
		expect(Math.abs(((await still.boundingBox())?.y ?? 0) - top)).toBeLessThan(
			2,
		)
		await counted.click()
		await expect(counted).toHaveCount(0)
	})
})
