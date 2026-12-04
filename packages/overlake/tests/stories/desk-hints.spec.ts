import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=experiments-desktop--desk&viewMode=story`
const VIEW = { width: 1440, height: 900 }

test.use({ viewport: VIEW })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`desk-glass`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	// The place arrives with a little motion. Wait until its rows are still.
	await page.locator(`desk-row`).first().hover({ trial: true })
})

/** The hints at the pointer, while they are out. */
function fan(page: Page): Locator {
	return page.locator(`key-fan[data-open]`)
}
/** The hints hung off the cursor row, while they are out. */
function rail(page: Page): Locator {
	return page.locator(`action-rail[data-open]`)
}
function world(page: Page): Locator {
	return page.locator(`desk-world`)
}

type Landing = {
	surface: `fan` | `none` | `rail`
	shape: string
	faults: string[]
}

/**
 * Where the hints landed for a pointer at `x`, `y`, and everything that is
 * wrong with it. A hint is never above the pointer or to its left, never
 * under the arrow, never past the edge of the desk, and never on another.
 */
function landing(page: Page, x: number, y: number): Promise<Landing> {
	return page.evaluate(
		([px, py]) => {
			// Measure the hints where they come to rest, not on their way there.
			for (const surface of document.querySelectorAll(`key-fan, action-rail`)) {
				for (const animation of surface.getAnimations({ subtree: true })) {
					animation.finish()
				}
			}
			const desk = document.querySelector(`desk-world`)?.getBoundingClientRect()
			const fanOut = document.querySelector(`key-fan[data-open]`)
			const railOut = document.querySelector(`action-rail[data-open]`)
			const faults: string[] = []
			if (desk === undefined) return { surface: `none`, shape: ``, faults }
			if (fanOut instanceof HTMLElement) {
				const plates = [...fanOut.querySelectorAll(`hint-plate`)].map((plate) =>
					plate.getBoundingClientRect(),
				)
				for (const plate of plates) {
					if (plate.left < px - 0.5) faults.push(`left of the pointer`)
					if (plate.top < py - 0.5) faults.push(`above the pointer`)
					if (plate.left < px + 13 && plate.top < py + 19) {
						faults.push(`under the arrow`)
					}
					if (
						plate.right > desk.right + 0.5 ||
						plate.bottom > desk.bottom + 0.5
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
				const shape = `${fanOut.dataset[`form`]} ${fanOut.dataset[`shape`]}`
				return { surface: `fan`, shape, faults }
			}
			if (railOut !== null) {
				const box = railOut.getBoundingClientRect()
				if (
					box.left < desk.left ||
					box.right > desk.right ||
					box.top < desk.top ||
					box.bottom > desk.bottom
				) {
					faults.push(`past the edge`)
				}
				return { surface: `rail`, shape: `rail`, faults }
			}
			return { surface: `none`, shape: ``, faults }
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

test(`resting the pointer on a row springs its hints below and to the right`, async ({
	page,
}) => {
	const row = page.locator(`desk-row`).nth(3)
	const box = await row.boundingBox()
	if (box === null) throw new Error(`the row has no box`)
	const x = Math.round(box.x + 120)
	const y = Math.round(box.y + box.height / 2)
	// The desk does not heed the pointer until its place has stopped moving,
	// so move until the row takes the cursor, and then rest.
	await expect
		.poll(async () => {
			await page.mouse.move(x - 6, y - 2)
			await page.mouse.move(x, y)
			return row.getAttribute(`data-cursor`)
		})
		.not.toBe(null)
	await expect(fan(page)).toHaveCount(1)
	const got = await landing(page, x, y)
	expect(got.shape).toBe(`full bow`)
	expect(got.faults).toEqual([])

	// The hints hold while the pointer goes down to the last of them.
	const last = await fan(page).locator(`hint-plate`).last().boundingBox()
	if (last === null) throw new Error(`the last hint has no box`)
	await page.mouse.move(last.x + 20, last.y + last.height / 2, { steps: 12 })
	await settled(page)
	await expect(fan(page)).toHaveCount(1)
})

test(`a right-click asks at once, and no hint is ever above or left of the pointer`, async ({
	page,
}) => {
	const faults: string[] = []
	const shapes = new Set<string>()
	let fans = 0
	for (const y of [70, 186, 302, 418, 534, 650, 766, 852]) {
		for (let x = 12; x < VIEW.width; x += 157) {
			// Out of reach of the last hints, so they let go.
			await page.mouse.move(4, 4)
			await page.mouse.move(x, y)
			await page.mouse.click(x, y, { button: `right` })
			await settled(page)
			const got = await landing(page, x, y)
			if (got.surface === `fan`) fans++
			if (got.shape !== ``) shapes.add(got.shape)
			for (const fault of got.faults) faults.push(`${x},${y}: ${fault}`)
		}
	}
	expect(faults).toEqual([])
	// It did look at hints, and at more than the one shape.
	expect(fans).toBeGreaterThan(20)
	expect(shapes.size).toBeGreaterThan(2)
})

test(`at rest the keys hang a rail off the cursor row, and Tab asks for it at once`, async ({
	page,
}) => {
	await page.keyboard.press(`s`)
	await page.keyboard.press(`s`)
	await page.keyboard.press(`s`)
	await expect(rail(page)).toHaveCount(1)

	// It lies on the lower edge of a cursor row, inside the desk.
	const hung = await page.evaluate(() => {
		const box = document
			.querySelector(`action-rail[data-open]`)
			?.getBoundingClientRect()
		if (box === undefined) return false
		return [...document.querySelectorAll(`desk-row[data-cursor]`)].some(
			(row) => {
				const edge = row.getBoundingClientRect()
				return (
					box.top > edge.top &&
					box.top < edge.bottom + 4 &&
					box.left >= edge.left - 1
				)
			},
		)
	})
	expect(hung).toBe(true)
	expect((await landing(page, 0, 0)).faults).toEqual([])

	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(0)
	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)
	await expect(rail(page)).toHaveCount(0)
})

test(`? turns the hints off and on; off, they come only when asked`, async ({
	page,
}) => {
	await page.keyboard.press(`?`)
	await expect(world(page)).toHaveAttribute(`data-hints`, `off`)

	// A rest of the keys does not bring them out.
	await page.keyboard.press(`s`)
	await page.waitForTimeout(800)
	await expect(rail(page)).toHaveCount(0)

	// Nor does a rest of the pointer, once the desk is heeding it.
	const row = page.locator(`desk-row`).nth(5)
	const box = await row.boundingBox()
	if (box === null) throw new Error(`the row has no box`)
	const x = Math.round(box.x + 120)
	const y = Math.round(box.y + box.height / 2)
	await expect
		.poll(async () => {
			await page.mouse.move(x - 6, y - 2)
			await page.mouse.move(x, y)
			return row.getAttribute(`data-cursor`)
		})
		.not.toBe(null)
	await page.waitForTimeout(1000)
	await expect(fan(page)).toHaveCount(0)
	await expect(rail(page)).toHaveCount(0)

	// Tab still asks.
	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)

	await page.keyboard.press(`?`)
	await expect(world(page)).toHaveAttribute(`data-hints`, `on`)
})
