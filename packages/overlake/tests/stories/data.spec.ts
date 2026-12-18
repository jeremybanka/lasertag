import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

test.use({ viewport: { width: 900, height: 1200 } })

async function visit(page: Page, id: string, ready: string): Promise<void> {
	await page.goto(`/iframe.html?id=${id}&viewMode=story`)
	await page.locator(ready).first().waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
}

test.describe(`data table`, () => {
	test.beforeEach(async ({ page }) => {
		await visit(page, `data--data-tables`, `data-table`)
	})

	/** The title of every row, top to bottom. */
	function titles(page: Page): Locator {
		return page.locator(`data-table tbody tr td:nth-child(2)`)
	}

	test(`a header sorts up, then down`, async ({ page }) => {
		const plays = page.getByRole(`columnheader`, { name: `plays` })
		await plays.getByRole(`button`).click()
		await expect(plays).toHaveAttribute(`aria-sort`, `ascending`)
		await expect(titles(page).first()).toHaveText(`Pivot`)
		await plays.getByRole(`button`).click()
		await expect(plays).toHaveAttribute(`aria-sort`, `descending`)
		await expect(titles(page).first()).toHaveText(`Turnstile`)
		await page
			.getByRole(`columnheader`, { name: `length` })
			.getByRole(`button`)
			.click()
		await expect(plays).not.toHaveAttribute(`aria-sort`)
		await expect(titles(page).first()).toHaveText(`Pivot`)
	})

	test(`the search narrows the rows and the count says so`, async ({
		page,
	}) => {
		await page.getByRole(`searchbox`, { name: `Search tracks` }).fill(`lin wei`)
		await expect(titles(page)).toHaveText([`Hollow Bells`, `Jump List`])
		await expect(page.locator(`data-table > small`)).toHaveText(`2 of 7 rows`)
		await page.getByRole(`searchbox`, { name: `Search tracks` }).fill(`nobody`)
		await expect(page.locator(`data-table tbody tr[data-empty]`)).toHaveText(
			`nothing matches`,
		)
	})

	test(`rows check one at a time or all shown at once`, async ({ page }) => {
		await page.getByRole(`checkbox`, { name: `Select Accent` }).check()
		await expect(page.getByRole(`row`, { name: /Accent/ })).toHaveAttribute(
			`aria-selected`,
			`true`,
		)
		await expect(page.locator(`data-table > small`)).toHaveText(
			`7 rows, 1 selected`,
		)
		await page
			.getByRole(`searchbox`, { name: `Search tracks` })
			.fill(`overlake`)
		await page.getByRole(`checkbox`, { name: `Select every row shown` }).check()
		await expect(page.locator(`data-table > small`)).toHaveText(
			`3 of 7 rows, 3 selected`,
		)
		await page
			.getByRole(`checkbox`, { name: `Select every row shown` })
			.uncheck()
		await expect(page.locator(`data-table > small`)).toHaveText(`3 of 7 rows`)
	})
})

test.describe(`data chart`, () => {
	test.beforeEach(async ({ page }) => {
		await visit(page, `data--data-charts`, `data-chart svg`)
	})

	function readout(page: Page, chart: number): Locator {
		return page.locator(`data-chart`).nth(chart).locator(`chart-readout`)
	}

	test(`at rest it reads out the last category`, async ({ page }) => {
		await expect(readout(page, 0).locator(`small`)).toHaveText(`dec`)
		await expect(readout(page, 0).locator(`strong`)).toHaveText(`1,480`)
		await expect(
			page.locator(`data-chart`).nth(0).locator(`chart-legend`),
		).toHaveCount(0)
		await expect(
			page.locator(`data-chart`).nth(1).locator(`text[data-name]`),
		).toHaveText([`Overlake`, `Night Bus`, `Panorama`])
		// Names at the lines' ends need no legend; bars have nowhere for them.
		await expect(
			page.locator(`data-chart`).nth(1).locator(`chart-legend`),
		).toHaveCount(0)
		await expect(
			page.locator(`data-chart`).nth(2).locator(`chart-legend > span`),
		).toHaveCount(2)
	})

	test(`the arrow keys and the pointer read out other categories`, async ({
		page,
	}) => {
		const plot = page.locator(`data-chart`).nth(1).locator(`svg`)
		await plot.focus()
		await page.keyboard.press(`Home`)
		await expect(readout(page, 1).locator(`small`)).toHaveText(`jan`)
		await expect(readout(page, 1).locator(`strong`)).toHaveText([
			`12`,
			`20`,
			`3`,
		])
		await page.keyboard.press(`ArrowRight`)
		await expect(readout(page, 1).locator(`small`)).toHaveText(`feb`)

		const box = await page
			.locator(`data-chart`)
			.nth(0)
			.locator(`svg`)
			.boundingBox()
		if (box === null) throw new Error(`the plot is not on screen`)
		await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2)
		await expect(readout(page, 0).locator(`small`)).toHaveText(`dec`)
		await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2)
		await expect(readout(page, 0).locator(`small`)).not.toHaveText(`dec`)
	})

	test(`the numbers button shows every figure as a table`, async ({ page }) => {
		const chart = page.locator(`data-chart`).nth(2)
		await chart.getByRole(`button`, { name: `numbers` }).click()
		await expect(
			chart.getByRole(`button`, { name: `numbers` }),
		).toHaveAttribute(`aria-pressed`, `true`)
		await expect(chart.locator(`svg[role="img"]`)).toHaveCount(0)
		await expect(chart.locator(`tbody tr`)).toHaveCount(4)
		await expect(chart.locator(`tbody tr`).last()).toHaveText(
			/q4\s*40,100\s*2,600/,
		)
	})
})
