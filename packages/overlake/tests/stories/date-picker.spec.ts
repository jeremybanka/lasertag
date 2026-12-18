import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=controls--date-entry&viewMode=story&globals=skyShows:off;grain:off`

test.use({ viewport: { width: 480, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`date-picker`).first().waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
})

/** The slab of the nth picker on the page. */
function field(page: Page, index: number): Locator {
	return page.locator(`date-picker picker-field > button`).nth(index)
}

/** One wheel of the page that is open. */
function wheel(page: Page, label: string): Locator {
	return page.locator(`date-picker[data-open] ol[aria-label="${label}"]`)
}

/** What the wheel's middle item shows: `12`, `04`, `2026`. */
function figure(page: Page, label: string): Locator {
	return wheel(page, label).locator(`li[data-slot="0"] > b`)
}

/** What is written under it: `December`, `Friday`. */
function caption(page: Page, label: string): Locator {
	return wheel(page, label).locator(`li[data-slot="0"] > small`)
}

function openPages(page: Page): Locator {
	return page.locator(`date-picker[data-open]`)
}

test(`a field opens its page on the date it shows`, async ({ page }) => {
	await expect(field(page, 0)).toHaveText(`4 December 2026`)
	await field(page, 0).click()
	await expect(openPages(page)).toHaveCount(1)
	await expect(figure(page, `Month`)).toHaveText(`12`)
	await expect(caption(page, `Month`)).toHaveText(`December`)
	await expect(figure(page, `Day`)).toHaveText(`04`)
	await expect(caption(page, `Day`)).toHaveText(`Friday`)
	await expect(figure(page, `Year`)).toHaveText(`2026`)
	await expect(wheel(page, `Month`)).toBeFocused()
})

test(`the arrows turn a wheel and go between wheels; Escape keeps nothing`, async ({
	page,
}) => {
	await field(page, 0).click()
	await expect(wheel(page, `Month`)).toBeFocused()

	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Month`)).toHaveText(`01`)
	// The day keeps its number and takes the new month's weekday.
	await expect(caption(page, `Day`)).toHaveText(`Sunday`)

	await page.keyboard.press(`ArrowRight`)
	await expect(wheel(page, `Day`)).toBeFocused()
	await page.keyboard.press(`ArrowUp`)
	await page.keyboard.press(`ArrowUp`)
	await expect(figure(page, `Day`)).toHaveText(`02`)
	await expect(caption(page, `Day`)).toHaveText(`Friday`)

	await page.keyboard.press(`ArrowRight`)
	await expect(wheel(page, `Year`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Year`)).toHaveText(`2027`)

	await page.keyboard.press(`Escape`)
	await expect(openPages(page)).toHaveCount(0)
	await expect(field(page, 0)).toHaveText(`4 December 2026`)
	await expect(field(page, 0)).toBeFocused()
})

test(`a mouse wheel turns one item for each notch`, async ({ page }) => {
	await field(page, 0).click()
	await wheel(page, `Day`).hover()
	await page.mouse.wheel(0, 100)
	await expect(figure(page, `Day`)).toHaveText(`05`)
	await page.mouse.wheel(0, 100)
	await expect(figure(page, `Day`)).toHaveText(`06`)
	// Chrome counts each of these as one click of the wheel, whatever its size.
	for (let click = 0; click < 3; click++) await page.mouse.wheel(0, -100)
	await expect(figure(page, `Day`)).toHaveText(`03`)
})

test(`a drag carries the wheel with it`, async ({ page }) => {
	await field(page, 0).click()
	const month = wheel(page, `Month`)
	await month.hover()
	const box = await month.boundingBox()
	if (box === null) throw new Error(`the month wheel has no box`)
	// The distance from one item to the next.
	const pitch = await month.evaluate((list) => {
		const item = list.querySelector(`li`)
		const gap = Number.parseFloat(getComputedStyle(list).rowGap) || 0
		return (item?.getBoundingClientRect().height ?? 0) + gap
	})
	expect(pitch).toBeGreaterThan(20)
	const x = box.x + box.width / 2
	const y = box.y + box.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x, y - pitch * 2, { steps: 8 })
	// Held still before letting go, so it is a drag and not a flick.
	await page.waitForTimeout(250)
	await page.mouse.up()
	await expect(wheel(page, `Month`)).not.toHaveAttribute(`data-dragging`)
	await expect(figure(page, `Month`)).toHaveText(`02`)
	await expect(caption(page, `Month`)).toHaveText(`February`)
})

test(`a tap on an item brings it to the middle`, async ({ page }) => {
	await field(page, 0).click()
	await wheel(page, `Year`).locator(`li[data-slot="1"]`).click()
	await expect(figure(page, `Year`)).toHaveText(`2027`)
	await wheel(page, `Year`).locator(`li[data-slot="-1"]`).click()
	await expect(figure(page, `Year`)).toHaveText(`2026`)
})

test(`a month too short for the day pulls the day back; Enter keeps the date`, async ({
	page,
}) => {
	await field(page, 0).click()
	await expect(wheel(page, `Month`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Month`)).toHaveText(`01`)

	// Back from the 4th, around the end of January, to the 31st.
	await page.keyboard.press(`ArrowRight`)
	await expect(wheel(page, `Day`)).toBeFocused()
	for (let turn = 0; turn < 4; turn++) await page.keyboard.press(`ArrowUp`)
	await expect(figure(page, `Day`)).toHaveText(`31`)

	await page.keyboard.press(`ArrowLeft`)
	await expect(wheel(page, `Month`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Month`)).toHaveText(`02`)
	await expect(figure(page, `Day`)).toHaveText(`28`)

	await page.keyboard.press(`Enter`)
	await expect(openPages(page)).toHaveCount(0)
	await expect(field(page, 0)).toHaveText(`28 February 2026`)
	await expect(field(page, 0)).toBeFocused()
})

test(`the cross leaves the old date and the tick keeps the new one`, async ({
	page,
}) => {
	const returning = field(page, 1)
	await expect(returning).toHaveText(`18 December 2026`)

	await returning.click()
	await expect(wheel(page, `Month`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Month`)).toHaveText(`01`)
	await page
		.locator(`date-picker[data-open] footer [aria-label="cancel"]`)
		.click()
	await expect(openPages(page)).toHaveCount(0)
	await expect(returning).toHaveText(`18 December 2026`)

	await returning.click()
	await expect(wheel(page, `Month`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Month`)).toHaveText(`01`)
	await page
		.locator(`date-picker[data-open] footer [aria-label="done"]`)
		.click()
	await expect(openPages(page)).toHaveCount(0)
	await expect(returning).toHaveText(`18 January 2026`)
	// The other pickers were not touched.
	await expect(field(page, 0)).toHaveText(`4 December 2026`)
})
