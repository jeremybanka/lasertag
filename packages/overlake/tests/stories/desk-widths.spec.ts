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
	return page.locator(`desk-space[data-space="0"] > space-head > nav > button`)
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

for (const width of [390, 600]) {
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
			await expect(page.locator(`bar-said`)).toBeHidden()
			await expect(page.locator(`bar-acts button`)).toHaveCount(4)
		} else {
			const place = await page.locator(`bar-said`).boundingBox()
			const keysBox = await page.locator(`bar-keys`).boundingBox()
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

for (const width of [700, 834, 900]) {
	test(`a ${width} pixel window shows two columns, the cursor's and the next`, async ({
		page,
	}) => {
		await open(page, width)
		await expect(column(page, 0)).toBeVisible()
		await expect(column(page, 1)).toBeVisible()
		await expect(column(page, 2)).toBeHidden()
		for (const index of [0, 1]) {
			const box = await column(page, index).boundingBox()
			expect(box?.width).toBeGreaterThanOrEqual(288)
		}
		expect(await runsOver(page)).toBe(false)
		// Every column is still named at the top, for the one out of view.
		await expect(names(page)).toHaveCount(3)
		await expect(names(page).nth(0)).toHaveAttribute(`aria-current`, `true`)
	})
}

test(`the pair moves only when the cursor leaves it`, async ({ page }) => {
	await open(page, 834)
	const shown = (): Promise<string> =>
		page.evaluate(() =>
			[...document.querySelectorAll(`desk-column[data-space="0"]`)]
				.map((one) => (one.getClientRects().length > 0 ? `1` : `0`))
				.join(``),
		)
	const steps: string[] = []
	for (const key of [`d`, `d`, `a`, `a`]) {
		await page.keyboard.press(key)
		steps.push(await shown())
	}
	// Into the second column, past it to the third, back to the second, back to the first.
	expect(steps).toEqual([`110`, `011`, `011`, `110`])
})

test(`a phone on its side has room for its rows and its bar`, async ({
	page,
}) => {
	await page.setViewportSize({ width: 844, height: 390 })
	await page.goto(STORY)
	await page.locator(`desk-glass`).waitFor()
	const bar = await page.locator(`command-bar`).boundingBox()
	expect((bar?.y ?? 0) + (bar?.height ?? 0)).toBeLessThanOrEqual(390)
	expect(
		await page.evaluate(
			() => document.documentElement.scrollHeight <= window.innerHeight,
		),
	).toBe(true)
	const row = await page.locator(`desk-row`).first().boundingBox()
	expect((row?.y ?? 0) + (row?.height ?? 0)).toBeLessThanOrEqual(bar?.y ?? 0)
})

test(`a notch and a home bar keep their room, and the bar's sky runs under the home bar`, async ({
	page,
}) => {
	// Chromium can stand in for a phone's screen edges.
	const cdp = await page.context().newCDPSession(page)
	await cdp.send(`Emulation.setSafeAreaInsetsOverride`, {
		insets: { top: 47, bottom: 34, left: 0, right: 0 },
	})
	await open(page, 390)
	const height = page.viewportSize()?.height ?? 0
	const header = await page
		.locator(`desk-space[data-space="0"] > space-head`)
		.boundingBox()
	expect(header?.y).toBeGreaterThanOrEqual(47)
	const bar = page.locator(`command-bar`)
	const box = await bar.boundingBox()
	// Still on the bottom edge, and taller by the home bar.
	expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(height)
	// The bar is as tall as a touch, 57.6 pixels, and the home bar's 34 under that.
	expect(box?.height).toBeGreaterThanOrEqual(57 + 34)
	const icons = await bar.locator(`bar-acts`).boundingBox()
	expect((icons?.y ?? 0) + (icons?.height ?? 0)).toBeLessThanOrEqual(
		height - 34,
	)
})

test(`a list keeps the row being read when the window changes`, async ({
	page,
}) => {
	await open(page, 1440)
	// Short, so that the list scrolls well past the row being read.
	await page.setViewportSize({ width: 1440, height: 600 })
	const list = column(page, 0).locator(`desk-list:not([data-ghost])`)
	/** The first row with any of itself in view. */
	const top = (): Promise<number> =>
		list.evaluate((element) => {
			const edge = element.getBoundingClientRect().top + 1
			return [...element.querySelectorAll(`desk-row`)].findIndex(
				(row) => row.getBoundingClientRect().bottom > edge,
			)
		})
	// A little way into the thirteenth row.
	await list.evaluate((element) => {
		const row = element.querySelector(`desk-row`)
		element.scrollTop = (row?.getBoundingClientRect().height ?? 0) * 12.3
	})
	await expect.poll(top).toBe(12)
	// Narrower, rows fold in two and are taller; the same row is still at the top.
	for (const width of [700, 390, 1440]) {
		await page.setViewportSize({ width, height: 600 })
		await expect.poll(top).toBe(12)
	}
})

test(`a phone zooms, and opens the palette, by its buttons`, async ({
	page,
}) => {
	await open(page, 390)
	const world = page.locator(`desk-world`)
	await page
		.getByRole(`button`, { name: `zoom out or in`, exact: true })
		.click()
	await expect(world).toHaveAttribute(`data-zoom`, `out`)
	// The rows are faint while they are far away, and whole again on the way in.
	const strength = (): Promise<string> =>
		page
			.locator(`desk-space[data-space="0"] > desk-columns`)
			.evaluate((columns) => getComputedStyle(columns).opacity)
	expect(Number(await strength())).toBeLessThan(0.3)
	await page
		.getByRole(`button`, { name: `zoom out or in`, exact: true })
		.click()
	await expect(world).toHaveAttribute(`data-zoom`, `in`)
	expect(await strength()).toBe(`1`)
	await page
		.getByRole(`button`, { name: `say what to do`, exact: true })
		.click()
	await expect(page.getByLabel(`Say what to do`, { exact: true })).toBeFocused()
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

test(`a phone's rows run from side to side, with their type on the page's margin`, async ({
	page,
}) => {
	await open(page, 390)
	const row = page.locator(`desk-row`).first()
	const band = await row.boundingBox()
	expect(band?.x).toBe(0)
	expect(band?.width).toBeGreaterThanOrEqual(375)
	const left = async (locator: Locator): Promise<number> =>
		Math.round((await locator.boundingBox())?.x ?? 0)
	// 24 reference pixels, as on every other page for a phone.
	expect(await left(row.locator(`row-lead`))).toBe(19)
	expect(
		await left(column(page, 0).locator(`column-views > nav > button`).first()),
	).toBe(19)
})

for (const [width, height] of [
	[390, 844],
	[1440, 900],
	[2200, 1000],
] as const) {
	test(`from far away the places stand evenly apart at ${width} by ${height}`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height })
		await page.goto(
			`/iframe.html?id=desktop--zoomed-out&viewMode=story&globals=skyShows:off;grain:off`,
		)
		const places = page.locator(`desk-space`)
		await expect(places).toHaveCount(9)
		const gaps = (): Promise<number[]> =>
			page.evaluate(() => {
				const glass = document.querySelector(`desk-glass`)
				const boxes = [...document.querySelectorAll(`desk-space`)].map(
					(place) => place.getBoundingClientRect(),
				)
				const [first, second, , fourth] = boxes
				const last = boxes.at(-1)
				const all = glass?.getBoundingClientRect()
				if (!first || !second || !fourth || !last || !all) return [0, 99]
				return [
					first.left - all.left,
					first.top - all.top,
					second.left - first.right,
					fourth.top - first.bottom,
					all.right - last.right,
					all.bottom - last.bottom,
				]
			})
		// Once the plane has come to rest.
		await expect
			.poll(async () => {
				const every = await gaps()
				return Math.max(...every) - Math.min(...every)
			})
			.toBeLessThan(1)
		expect(Math.min(...(await gaps()))).toBeGreaterThan(6)
	})
}
