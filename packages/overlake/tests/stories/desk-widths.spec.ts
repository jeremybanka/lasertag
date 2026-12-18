import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=experiments-desktop--desk&viewMode=story&globals=skyShows:off;grain:off`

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

for (const width of [390, 600, 900, 1440]) {
	test(`a ${width} pixel window keeps every column wide enough to read`, async ({
		page,
	}) => {
		await open(page, width)
		for (const index of [0, 1, 2]) {
			const box = await column(page, index).boundingBox()
			expect(box?.width).toBeGreaterThanOrEqual(Math.min(290, width - 100))
		}
		// What a message is about is never squeezed away to make room.
		const about = column(page, 0).locator(`desk-row > span`).first()
		expect((await about.boundingBox())?.width).toBeGreaterThan(60)
		// The place and the keys share the bar without lying on each other.
		const place = await page.locator(`status-place`).boundingBox()
		const keys = await page.locator(`status-keys`).boundingBox()
		expect((place?.x ?? 0) + (place?.width ?? 0)).toBeLessThanOrEqual(
			keys?.x ?? 0,
		)
	})
}

test(`the keys bring a column that is cut short all the way in`, async ({
	page,
}) => {
	await open(page, 600)
	await expect(column(page, 2)).not.toBeInViewport()
	await page.keyboard.press(`d`)
	await page.keyboard.press(`d`)
	await expect(column(page, 2)).toBeInViewport({ ratio: 0.99 })
	await page.keyboard.press(`a`)
	await page.keyboard.press(`a`)
	await expect(column(page, 0)).toBeInViewport({ ratio: 0.99 })
})

test(`so does a press on the part of it that shows`, async ({ page }) => {
	await open(page, 600)
	await expect(column(page, 1)).not.toBeInViewport({ ratio: 0.99 })
	await page.mouse.click(500, 300)
	await expect(column(page, 1)).toBeInViewport({ ratio: 0.99 })
})
