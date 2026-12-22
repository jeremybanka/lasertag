import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=desktop--desk&viewMode=story&globals=skyShows:off;grain:off`

test.use({ viewport: { width: 1440, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`desk-glass`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	// The place arrives with a little motion. Wait until its rows are still.
	await page.locator(`desk-row`).first().hover({ trial: true })
})

/** The first column of the first place: inbox, flagged, unread, sent, drafts. */
function column(page: Page): Locator {
	return page.locator(`desk-column[data-space="0"][data-column="0"]`)
}
/** The header of the view the column is showing. */
function showing(page: Page): Locator {
	return column(page).locator(`nav button[aria-current="true"]`)
}
/** The page that is showing. */
function list(page: Page): Locator {
	return column(page).locator(`desk-list:not([data-ghost])`)
}
/** The rows of the page drawn beside it while a swipe has both in view. */
function beside(page: Page): Locator {
	return column(page).locator(`desk-list[data-ghost] desk-row`)
}
/** How far the page lies from where it rests, in CSS pixels. */
function adrift(page: Page): Promise<number> {
	return list(page).evaluate(
		(element) => Number.parseFloat(getComputedStyle(element).translate) || 0,
	)
}
/**
 * One event of the kind a trackpad sends: a few pixels, with none of the
 * old measures a wheel's click carries. A browser driven by a test has only
 * a wheel that clicks, so these are made by hand.
 */
function stroke(target: Locator, x: number, y: number): Promise<void> {
	return target.evaluate(
		(element, [deltaX, deltaY]) => {
			element.dispatchEvent(
				new WheelEvent(`wheel`, {
					deltaX,
					deltaY,
					bubbles: true,
					cancelable: true,
				}),
			)
		},
		[x, y] as const,
	)
}
/** How far apart a trackpad sends its events, in milliseconds. */
const CADENCE = 12

/**
 * Fingers on a trackpad: a stream of small events, `CADENCE` apart. A
 * trackpad's stream is told from a wheel's clicks partly by how close
 * together it comes, so it is sent from inside the page, and each event says
 * when the fingers made it. A busy test machine may hold the events back, as
 * a slow frame does, but cannot stretch the gaps between them.
 *
 * Returns the furthest the column's page was seen from where it rests, the
 * most rows seen beside it, on the way, and how many events had been sent
 * when the column first showed another view (0 if it never did).
 */
function stream(
	target: Locator,
	x: number,
	y: number,
	count: number,
): Promise<{ furthest: number; besideIt: number; turnedAt: number }> {
	return target.evaluate(
		async (element, [deltaX, deltaY, times, gap]) => {
			const column = element.closest(`desk-column`)
			const view = (): string | null | undefined =>
				column?.querySelector(`nav button[aria-current="true"]`)?.textContent
			const before = view()
			let furthest = 0
			let besideIt = 0
			let turnedAt = 0
			const start = performance.now()
			for (let sent = 0; sent < times; sent++) {
				const event = new WheelEvent(`wheel`, {
					deltaX,
					deltaY,
					bubbles: true,
					cancelable: true,
				})
				Object.defineProperty(event, `timeStamp`, { value: start + sent * gap })
				element.dispatchEvent(event)
				const page = column?.querySelector(`desk-list:not([data-ghost])`)
				if (page) {
					const adrift = Number.parseFloat(getComputedStyle(page).translate)
					furthest = Math.max(furthest, Math.abs(adrift) || 0)
				}
				besideIt = Math.max(
					besideIt,
					column?.querySelectorAll(`desk-list[data-ghost] desk-row`).length ??
						0,
				)
				await new Promise((resolve) => setTimeout(resolve, gap))
				if (turnedAt === 0 && view() !== before) turnedAt = sent + 1
			}
			return { furthest, besideIt, turnedAt }
		},
		[x, y, count, CADENCE] as const,
	)
}
/** Fingers going sideways over the column's page, for `distance` pixels. */
function swipe(
	page: Page,
	distance: number,
): Promise<{ furthest: number; besideIt: number; turnedAt: number }> {
	const each = distance > 0 ? 16 : -16
	return stream(list(page), each, 0, Math.ceil(Math.abs(distance) / 16))
}

test(`one click of the wheel over the headers turns one view`, async ({
	page,
}) => {
	await column(page).locator(`column-views`).hover()
	await expect(showing(page)).toHaveText(`inbox`)
	await page.mouse.wheel(0, 100)
	await expect(showing(page)).toHaveText(`flagged`)
	await page.mouse.wheel(0, 100)
	await expect(showing(page)).toHaveText(`unread`)
	await page.mouse.wheel(0, -100)
	await expect(showing(page)).toHaveText(`flagged`)
})

test(`a wheel whose clicks are small still turns one view for each`, async ({
	page,
}) => {
	await column(page).locator(`column-views`).hover()
	await page.mouse.wheel(0, 4)
	await expect(showing(page)).toHaveText(`flagged`)
	await page.mouse.wheel(0, 4)
	await expect(showing(page)).toHaveText(`unread`)
	await page.mouse.wheel(0, -4)
	await expect(showing(page)).toHaveText(`flagged`)
})

test(`a small event that nothing follows is taken for a click`, async ({
	page,
}) => {
	const headers = column(page).locator(`column-views`)
	await stroke(headers, 0, 4)
	await expect(showing(page)).toHaveText(`flagged`)
	await stroke(headers, 0, 4)
	await expect(showing(page)).toHaveText(`unread`)
})

test(`up and down on a trackpad over the headers turns one view for a swipe`, async ({
	page,
}) => {
	await stream(column(page).locator(`column-views`), 0, 9, 30)
	await expect(showing(page)).toHaveText(`flagged`)
	await page.waitForTimeout(300)
	await expect(showing(page)).toHaveText(`flagged`)
})

test(`Alt and one click of the wheel pulls back, and one more comes in`, async ({
	page,
}) => {
	const world = page.locator(`desk-world`)
	await list(page).hover()
	await page.keyboard.down(`Alt`)
	await page.mouse.wheel(0, 100)
	await expect(world).toHaveAttribute(`data-zoom`, `out`)
	await page.mouse.wheel(0, -100)
	await expect(world).toHaveAttribute(`data-zoom`, `in`)
	// A small click is enough too.
	await page.mouse.wheel(0, 4)
	await expect(world).toHaveAttribute(`data-zoom`, `out`)
	await page.keyboard.up(`Alt`)
})

test(`a wheel sent sideways with Shift turns a view a click, and carries nothing`, async ({
	page,
}) => {
	await list(page).hover()
	await page.keyboard.down(`Shift`)
	await page.mouse.wheel(100, 0)
	await page.keyboard.up(`Shift`)
	await expect(showing(page)).toHaveText(`flagged`)
	expect(await adrift(page)).toBe(0)
	await expect(beside(page)).toHaveCount(0)
})

test(`fingers on a trackpad carry the page, and past the middle it turns once`, async ({
	page,
}) => {
	await list(page).hover()
	const width = await list(page).evaluate((element) => element.clientWidth)
	// The fingers carry the page past the middle and lift, and the swipe
	// coasts on as far again. A trackpad sends that as one stream; sent as
	// two, a busy test machine leaves a gap between them that no trackpad
	// would, and the coast is taken for a second swipe.
	const fingers = Math.ceil((width * 0.5 + 16) / 16)
	const { furthest, besideIt, turnedAt } = await swipe(page, width * 1.5 + 16)
	// It went with the fingers, with the next view's page beside it.
	expect(furthest).toBeGreaterThan(width * 0.25)
	expect(besideIt).toBeGreaterThan(0)
	// It turned past the middle, while the fingers were still on it...
	expect(turnedAt).toBeGreaterThan(0)
	expect(turnedAt).toBeLessThanOrEqual(fingers)
	// ...and the coast turned nothing more.
	await expect(showing(page)).toHaveText(`flagged`)

	// Both pages come to rest, and the one that was left is put away.
	await expect.poll(() => adrift(page)).toBe(0)
	await expect(beside(page)).toHaveCount(0)
	await expect(page.locator(`desk-row[data-cursor]`)).toHaveCount(1)
})

test(`let go a little way along, the page goes back; further, it turns`, async ({
	page,
}) => {
	await list(page).hover()
	const width = await list(page).evaluate((element) => element.clientWidth)

	const short = await swipe(page, width * 0.1)
	expect(short.furthest).toBeGreaterThan(0)
	await expect.poll(() => adrift(page)).toBe(0)
	await expect(beside(page)).toHaveCount(0)
	await expect(showing(page)).toHaveText(`inbox`)

	// The other way, a third of the page: back around to the last view.
	await page.waitForTimeout(400)
	await swipe(page, width * -0.33)
	await expect(showing(page)).toHaveText(`drafts`)
	await expect.poll(() => adrift(page)).toBe(0)
	await expect(beside(page)).toHaveCount(0)
})

test(`a size is written with its unit, at the end of its row`, async ({
	page,
}) => {
	const first = page
		.locator(`desk-column[data-space="0"][data-column="1"] desk-row`)
		.first()
	await expect(first.locator(`small`)).toHaveText(/^\d+\.\d MB$/)
	await expect(first.locator(`row-lead`)).toHaveText(/^\d\d:\d\d$/)
})
