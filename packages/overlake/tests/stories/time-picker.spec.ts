import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=controls--time-entry&viewMode=story&globals=skyShows:off;grain:off`

test.use({ viewport: { width: 480, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`time-picker`).first().waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
})

/** The slab of the nth picker on the page. */
function field(page: Page, index: number): Locator {
	return page.locator(`time-picker picker-field > button`).nth(index)
}

/** One wheel of the page that is open. */
function wheel(page: Page, label: string): Locator {
	return page.locator(`time-picker[data-open] ol[aria-label="${label}"]`)
}

/** What the wheel's middle item shows. */
function figure(page: Page, label: string): Locator {
	return wheel(page, label).locator(`li[data-slot="0"] > b`)
}

function openPages(page: Page): Locator {
	return page.locator(`time-picker[data-open]`)
}

test(`a 12-hour field opens three wheels on the time it shows`, async ({
	page,
}) => {
	await expect(field(page, 0)).toHaveText(`6:45 AM`)
	await field(page, 0).click()
	await expect(openPages(page)).toHaveCount(1)
	await expect(figure(page, `Hour`)).toHaveText(`6`)
	await expect(figure(page, `Minute`)).toHaveText(`45`)
	await expect(figure(page, `Half of the day`)).toHaveText(`AM`)
	await expect(wheel(page, `Hour`)).toBeFocused()
})

test(`the minutes go around, AM turns to PM and stops there, and Enter keeps it`, async ({
	page,
}) => {
	await field(page, 0).click()
	await page.keyboard.press(`ArrowRight`)
	await expect(wheel(page, `Minute`)).toBeFocused()
	for (let turn = 0; turn < 20; turn++) await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Minute`)).toHaveText(`05`)

	await page.keyboard.press(`ArrowRight`)
	await expect(wheel(page, `Half of the day`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Half of the day`)).toHaveText(`PM`)
	await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Half of the day`)).toHaveText(`PM`)

	await page.keyboard.press(`Enter`)
	await expect(openPages(page)).toHaveCount(0)
	await expect(field(page, 0)).toHaveText(`6:05 PM`)
	await expect(field(page, 0)).toBeFocused()
})

test(`a 24-hour field has two wheels, and the cross keeps nothing`, async ({
	page,
}) => {
	await expect(field(page, 1)).toHaveText(`18:30`)
	await field(page, 1).click()
	await expect(figure(page, `Hour`)).toHaveText(`18`)
	await expect(wheel(page, `Half of the day`)).toHaveCount(0)
	for (let turn = 0; turn < 7; turn++) await page.keyboard.press(`ArrowDown`)
	await expect(figure(page, `Hour`)).toHaveText(`01`)
	await page
		.locator(`time-picker[data-open] footer [aria-label="cancel"]`)
		.click()
	await expect(openPages(page)).toHaveCount(0)
	await expect(field(page, 1)).toHaveText(`18:30`)

	await field(page, 1).click()
	for (let turn = 0; turn < 7; turn++) await page.keyboard.press(`ArrowDown`)
	await page
		.locator(`time-picker[data-open] footer [aria-label="done"]`)
		.click()
	await expect(field(page, 1)).toHaveText(`01:30`)
	await expect(field(page, 0)).toHaveText(`6:45 AM`)
})

test(`a disabled field does not open`, async ({ page }) => {
	await expect(field(page, 2)).toBeDisabled()
})

/**
 * Flick a wheel upward as a finger would: five strokes of 30 pixels, 24
 * milliseconds apart, let go while still moving. Gives where the wheel's
 * middle was.
 *
 * Each event says when it was made. Otherwise a busy machine makes a slow
 * flick, or a pause before the release, and a wheel rightly does not glide.
 */
async function flick(page: Page, label: string): Promise<[number, number]> {
	const box = await wheel(page, label).boundingBox()
	if (box === null) throw new Error(`the wheel has no box`)
	const x = box.x + box.width / 2
	const y = box.y + box.height / 2
	const input = await page.context().newCDPSession(page)
	const start = Date.now()
	const send = (
		type: `mouseMoved` | `mousePressed` | `mouseReleased`,
		stroke: number,
	): Promise<unknown> =>
		input.send(`Input.dispatchMouseEvent`, {
			type,
			x,
			y: y - stroke * 30,
			button: `left`,
			buttons: type === `mouseReleased` ? 0 : 1,
			clickCount: type === `mouseMoved` ? 0 : 1,
			timestamp: (start + stroke * 24) / 1000,
		})
	await page.mouse.move(x, y)
	await send(`mousePressed`, 0)
	for (let stroke = 1; stroke <= 5; stroke++) await send(`mouseMoved`, stroke)
	await send(`mouseReleased`, 5)
	await input.detach()
	return [x, y]
}

/** The wheel has come to rest, with an item in the middle and none pulled. */
async function atRest(page: Page, label: string): Promise<void> {
	await expect(wheel(page, label)).not.toHaveAttribute(`data-dragging`)
	expect(
		await wheel(page, label).evaluate((ol) =>
			ol.style.getPropertyValue(`--pulled`),
		),
	).toBe(``)
}

test(`a flicked wheel spins on, slows, and comes to rest on an item`, async ({
	page,
}) => {
	await field(page, 1).click()
	await expect(figure(page, `Minute`)).toHaveText(`30`)
	await flick(page, `Minute`)
	// The strokes themselves carry it one item, and then it glides.
	await expect(wheel(page, `Minute`)).toHaveAttribute(`data-dragging`)
	await atRest(page, `Minute`)
	// Further than the strokes carried it, and not without end.
	const minute = Number(await figure(page, `Minute`).textContent())
	expect(minute).toBeGreaterThan(31)
	expect(minute).toBeLessThan(50)
})

test(`a touch catches a spinning wheel where it is, and is no tap`, async ({
	page,
}) => {
	await field(page, 1).click()
	const [x, y] = await flick(page, `Minute`)
	await page.waitForTimeout(80)
	await page.mouse.click(x, y)
	const caught = await figure(page, `Minute`).textContent()
	await atRest(page, `Minute`)
	await page.waitForTimeout(400)
	await expect(figure(page, `Minute`)).toHaveText(caught ?? ``)
	// Caught early, it went less far than a glide left alone.
	expect(Number(caught)).toBeLessThan(35)
	await expect(openPages(page)).toHaveCount(1)
})
