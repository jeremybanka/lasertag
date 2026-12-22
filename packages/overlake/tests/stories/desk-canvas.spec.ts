import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=desktop--pointer-hints&viewMode=story&globals=skyShows:off;grain:off`
const VIEW = { width: 1440, height: 900 }

test.use({ viewport: VIEW })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`desk-canvas`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	// The story opens with its hints out, to show them. Put them away.
	await expect(fan(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)
	await expect(fan(page)).toHaveCount(0)
})

/** The hints at the pointer, while they are out. */
function fan(page: Page): Locator {
	return page.locator(`key-fan[data-open]`)
}
function marks(page: Page): Locator {
	return page.locator(`canvas-mark`)
}

/** The point a mark is set down at. It has no size, so it has no box. */
function point(mark: Locator): Promise<{ x: number; y: number }> {
	return mark.evaluate((element) => {
		const box = element.getBoundingClientRect()
		return { x: box.left, y: box.top }
	})
}

type Landing = { shape: string; faults: string[] }

/**
 * Where the hints landed for a pointer at `x`, `y`, and everything that is
 * wrong with it. A hint is never above the pointer or to its left, never
 * under the arrow, never past the edge of the sheet, and never on another.
 *
 * The one exception is the last pixels of the right and bottom edges, where
 * nothing fits. There the hints are their keys alone, and they step back
 * from the edge only as far as it makes them: they end hard against it.
 */
function landing(page: Page, x: number, y: number): Promise<Landing> {
	return page.evaluate(
		([px, py]) => {
			const out = document.querySelector(`key-fan[data-open]`)
			const sheet = document
				.querySelector(`canvas-sheet`)
				?.getBoundingClientRect()
			const faults: string[] = []
			if (!(out instanceof HTMLElement) || sheet === undefined) {
				return { shape: ``, faults }
			}
			// Measure the hints where they come to rest, not on their way there.
			for (const animation of out.getAnimations({ subtree: true })) {
				animation.finish()
			}
			const plates = [...out.querySelectorAll(`button`)].map((plate) =>
				plate.getBoundingClientRect(),
			)
			const left = Math.min(...plates.map((plate) => plate.left))
			const top = Math.min(...plates.map((plate) => plate.top))
			const right = Math.max(...plates.map((plate) => plate.right))
			const bottom = Math.max(...plates.map((plate) => plate.bottom))
			const back = { x: left < px - 0.5, y: top < py - 0.5 }
			if (back.x || back.y) {
				if (out.dataset[`form`] !== `compact`) {
					faults.push(`stepped back with its words`)
				}
				if (back.x && sheet.right - right > 12) {
					faults.push(`further left than the edge asks`)
				}
				if (back.y && sheet.bottom - bottom > 12) {
					faults.push(`further up than the edge asks`)
				}
			}
			for (const plate of plates) {
				if (
					!(back.x || back.y) &&
					plate.left < px + 13 &&
					plate.top < py + 19
				) {
					faults.push(`under the arrow`)
				}
				if (
					plate.right > sheet.right + 0.5 ||
					plate.bottom > sheet.bottom + 0.5
				) {
					faults.push(`past the edge`)
				}
			}
			const stacked = plates.some((a, i) =>
				plates.some(
					(b, j) =>
						j > i &&
						a.left < b.right - 0.5 &&
						b.left < a.right - 0.5 &&
						a.top < b.bottom - 0.5 &&
						b.top < a.bottom - 0.5,
				),
			)
			if (stacked) faults.push(`on another hint`)
			const shape = `${out.dataset[`form`]} ${out.dataset[`shape`]}`
			return { shape, faults }
		},
		[x, y] as const,
	)
}

/** Two frames: long enough for a change of state to reach the page. */
function settled(page: Page): Promise<void> {
	return page.evaluate(
		() =>
			new Promise<void>((resolve) => {
				requestAnimationFrame(() => {
					requestAnimationFrame(() => {
						resolve()
					})
				})
			}),
	)
}

test(`resting the pointer on the sheet springs hints below it and to its right`, async ({
	page,
}) => {
	await page.mouse.move(694, 398)
	await page.mouse.move(700, 400)
	await expect(fan(page)).toHaveCount(1)
	const got = await landing(page, 700, 400)
	expect(got.shape).toBe(`full bow`)
	expect(got.faults).toEqual([])

	// They are the action rail's hints: the same key, packed three deep.
	const sizes = await fan(page)
		.locator(`button`)
		.evaluateAll((plates) =>
			plates.map((plate) => ({
				key: [
					plate.querySelector(`kbd`)?.getBoundingClientRect().width,
					plate.querySelector(`kbd`)?.getBoundingClientRect().height,
				].join(`×`),
				top: plate.getBoundingClientRect().top,
			})),
		)
	// An upright key, 14 by 18.
	expect([...new Set(sizes.map((size) => size.key))]).toEqual([`14×18`])
	// Undo acts on the whole sheet, not here, so it is not hinted here.
	await expect(fan(page).locator(`button`)).toHaveCount(5)
	await expect(fan(page)).not.toContainText(`undo`)
	const tops = [...new Set(sizes.map((size) => size.top))].sort((a, b) => a - b)
	expect(tops.length).toBe(3)
	expect((tops[2] ?? 0) - (tops[0] ?? 0)).toBe(40)

	// The hints hold while the pointer goes down to the last of them.
	const last = await fan(page).locator(`button`).last().boundingBox()
	if (last === null) throw new Error(`the last hint has no box`)
	await page.mouse.move(last.x + 20, last.y + last.height / 2, { steps: 12 })
	await settled(page)
	await expect(fan(page)).toHaveCount(1)

	// And let go once it is well away from them.
	await page.mouse.move(1100, 700, { steps: 6 })
	await settled(page)
	await expect(fan(page)).toHaveCount(0)
})

test(`a right-click asks at once, and no hint is ever above or left of the pointer`, async ({
	page,
}) => {
	const faults: string[] = []
	const shapes = new Set<string>()
	let fans = 0
	for (const y of [50, 166, 282, 398, 514, 630, 746, 800, 838]) {
		for (let x = 12; x < VIEW.width; x += 157) {
			// Off the sheet and out of reach of the last hints, so they let go.
			await page.mouse.move(4, 4)
			await page.mouse.move(x, y)
			await page.mouse.click(x, y, { button: `right` })
			await settled(page)
			const got = await landing(page, x, y)
			if (got.shape !== ``) {
				fans++
				shapes.add(got.shape)
			}
			for (const fault of got.faults) faults.push(`${x},${y}: ${fault}`)
		}
	}
	expect(faults).toEqual([])
	// It did look at hints, and at more than the one shape.
	expect(fans).toBeGreaterThan(60)
	expect(shapes.size).toBeGreaterThan(2)
})

test(`a key acts where the pointer is, and the mark it leaves is the news`, async ({
	page,
}) => {
	await expect(marks(page)).toHaveCount(6)
	await page.mouse.move(794, 298)
	await page.mouse.move(800, 300)
	await page.keyboard.press(`f`)
	await expect(marks(page)).toHaveCount(7)
	const made = await point(marks(page).last())
	expect(Math.abs(made.x - 800)).toBeLessThanOrEqual(1)
	expect(Math.abs(made.y - 300)).toBeLessThanOrEqual(1)
	await expect(marks(page).last()).toHaveText(`flag`)

	// `x` takes up the mark nearest the pointer, `z` puts it back, and Shift
	// and `z` takes it up again.
	await page.keyboard.press(`x`)
	await expect(marks(page)).toHaveCount(6)
	await page.keyboard.press(`z`)
	await expect(marks(page)).toHaveCount(7)
	await page.keyboard.press(`z`)
	await expect(marks(page)).toHaveCount(6)
	await page.keyboard.press(`Shift+Z`)
	await expect(marks(page)).toHaveCount(7)
	await page.keyboard.press(`Shift+Z`)
	await expect(marks(page)).toHaveCount(6)
	// Anything new done, there is nothing left to redo.
	await page.keyboard.press(`z`)
	await page.keyboard.press(`g`)
	await page.keyboard.press(`Shift+Z`)
	await settled(page)
	await expect(marks(page)).toHaveCount(7)
	await expect(page.locator(`canvas-sheet[data-grid]`)).toHaveCount(0)
	await page.keyboard.press(`z`)
	await page.keyboard.press(`z`)
	await expect(marks(page)).toHaveCount(6)
	await expect(page.locator(`canvas-sheet[data-grid]`)).toHaveCount(1)

	// Away from every mark, `x` takes up nothing.
	await page.mouse.move(1300, 120)
	await page.keyboard.press(`x`)
	await settled(page)
	await expect(marks(page)).toHaveCount(6)

	await page.keyboard.press(`g`)
	await expect(page.locator(`canvas-sheet[data-grid]`)).toHaveCount(0)
	await page.keyboard.press(`g`)
	await expect(page.locator(`canvas-sheet[data-grid]`)).toHaveCount(1)
})

test(`a hint can be clicked, and acts where it was asked for`, async ({
	page,
}) => {
	await page.mouse.move(594, 498)
	await page.mouse.move(600, 500)
	await page.mouse.click(600, 500, { button: `right` })
	await expect(fan(page)).toHaveCount(1)
	await fan(page).locator(`button`).nth(1).click()
	await expect(fan(page)).toHaveCount(0)
	await expect(marks(page)).toHaveCount(7)
	await expect(marks(page).last()).toHaveText(`stop`)
	// Where the hints were asked for, not where the click on one landed.
	const made = await point(marks(page).last())
	expect(Math.abs(made.x - 600)).toBeLessThanOrEqual(1)
	expect(Math.abs(made.y - 500)).toBeLessThanOrEqual(1)
})

test(`? turns the hints off and on; off, they come only when asked`, async ({
	page,
}) => {
	await page.keyboard.press(`?`)
	await expect(page.locator(`desk-canvas`)).toHaveAttribute(`data-hints`, `off`)

	// A rest of the pointer does not bring them out.
	await page.mouse.move(694, 398)
	await page.mouse.move(700, 400)
	await page.waitForTimeout(1000)
	await expect(fan(page)).toHaveCount(0)

	// A right-click still asks.
	await page.mouse.click(700, 400, { button: `right` })
	await expect(fan(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)
	await expect(fan(page)).toHaveCount(0)

	await page.keyboard.press(`?`)
	await expect(page.locator(`desk-canvas`)).toHaveAttribute(`data-hints`, `on`)
})

test(`in the last pixels of an edge the hints are keys, stepped back to fit`, async ({
	page,
}) => {
	for (const [x, y] of [
		[1436, 400],
		[700, 860],
		[1436, 860],
	] as const) {
		await page.mouse.move(4, 4)
		await page.mouse.move(x, y)
		await page.mouse.click(x, y, { button: `right` })
		await expect(fan(page)).toHaveCount(1)
		const got = await landing(page, x, y)
		expect(got.shape).toMatch(/^compact /)
		expect(got.faults).toEqual([])
	}
	// The key still acts where it was asked, not where the hints stepped back to.
	await page.keyboard.press(`f`)
	const made = await point(marks(page).last())
	expect(Math.abs(made.x - 1436)).toBeLessThanOrEqual(1)
	expect(Math.abs(made.y - 860)).toBeLessThanOrEqual(1)
})

test(`Tab asks for the hints where the pointer is, and puts them away`, async ({
	page,
}) => {
	await page.keyboard.press(`?`)
	await page.mouse.move(694, 398)
	await page.mouse.move(700, 400)
	await page.keyboard.press(`Tab`)
	await expect(fan(page)).toHaveCount(1)
	expect((await landing(page, 700, 400)).faults).toEqual([])
	await expect(page.locator(`desk-canvas`)).toBeFocused()
	await page.keyboard.press(`Tab`)
	await expect(fan(page)).toHaveCount(0)
})

test(`the keys along the bottom are buttons, where they need no place`, async ({
	page,
}) => {
	const keys = page.locator(`canvas-keys`)
	const before = await marks(page).count()
	await page.mouse.move(700, 400)
	await page.keyboard.press(`f`)
	await expect(marks(page)).toHaveCount(before + 1)
	await keys.locator(`button`).filter({ hasText: `undo` }).click()
	await expect(marks(page)).toHaveCount(before)
	await keys.locator(`button`).filter({ hasText: `redo` }).click()
	await expect(marks(page)).toHaveCount(before + 1)
	await keys.locator(`button`).filter({ hasText: `hints` }).click()
	await expect(page.locator(`desk-canvas`)).toHaveAttribute(`data-hints`, `off`)
})
