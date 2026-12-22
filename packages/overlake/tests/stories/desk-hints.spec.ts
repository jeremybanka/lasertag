/* cspell:ignore keyshortcuts */
import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=desktop--desk&viewMode=story&globals=skyShows:off;grain:off`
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

/** The hints hung off the cursor row, while they are out. */
function rail(page: Page): Locator {
	return page.locator(`action-rail[data-open]`)
}
function world(page: Page): Locator {
	return page.locator(`desk-world`)
}

/**
 * How the rail hangs: `under` a cursor row or `over` one, holding on to it
 * by a few pixels and starting where it starts, or else what is wrong with
 * it. It is never past the edge of the desk.
 */
function hanging(page: Page): Promise<string> {
	return page.evaluate(() => {
		const desk = document.querySelector(`desk-world`)?.getBoundingClientRect()
		const box = document
			.querySelector(`action-rail[data-open]`)
			?.getBoundingClientRect()
		if (desk === undefined || box === undefined) return `no rail`
		if (
			box.left < desk.left ||
			box.right > desk.right ||
			box.top < desk.top ||
			box.bottom > desk.bottom
		) {
			return `past the edge`
		}
		for (const row of document.querySelectorAll(`desk-row[data-cursor]`)) {
			const edge = row.getBoundingClientRect()
			if (Math.abs(box.left - edge.left) > 1) continue
			// It holds on to its row by a few pixels, and no more.
			const under = edge.bottom - box.top
			const over = box.bottom - edge.top
			if (under >= -1 && under <= 5) return `under`
			if (over >= -1 && over <= 5) return `over`
		}
		return `not against a cursor row`
	})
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

test(`resting the pointer on a row hangs its hints under the row, not at the pointer`, async ({
	page,
}) => {
	const row = page.locator(`desk-row`).nth(3)
	const box = await row.boundingBox()
	if (box === null) throw new Error(`the row has no box`)
	const nextBefore = await page.locator(`desk-row`).nth(4).boundingBox()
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
	await expect(rail(page)).toHaveCount(1)
	// A row is too small a thing for hints sprung from the pointer.
	await expect(page.locator(`key-fan`)).toHaveCount(0)
	expect(await hanging(page)).toBe(`under`)
	// Undo acts on the whole desk, not on the row, so it is not on the rail.
	await expect(rail(page)).not.toContainText(`undo`)

	// It is this row's rail, and the row is whole above it.
	const hung = await rail(page).boundingBox()
	if (hung === null) throw new Error(`the rail has no box`)
	expect(box.y + box.height - hung.y).toBeLessThanOrEqual(5)
	expect(box.y + box.height - hung.y).toBeGreaterThanOrEqual(0)

	// It is cut out of the rows beneath, which neither move nor dim for it.
	const next = page.locator(`desk-row`).nth(4)
	expect(Math.round((await next.boundingBox())?.y ?? 0)).toBe(
		Math.round(nextBefore?.y ?? -1),
	)
	expect(
		await next
			.locator(`strong`)
			.evaluate((name) => getComputedStyle(name).opacity),
	).toBe(`1`)

	// It holds while the pointer goes down to the last of its hints.
	const last = await rail(page).locator(`button`).last().boundingBox()
	if (last === null) throw new Error(`the last hint has no box`)
	await page.mouse.move(last.x + 20, last.y + last.height / 2, { steps: 12 })
	await settled(page)
	await expect(rail(page)).toHaveCount(1)

	// And lets go when the pointer goes to another row.
	const other = await page.locator(`desk-row`).nth(9).boundingBox()
	if (other === null) throw new Error(`the other row has no box`)
	await page.mouse.move(other.x + 500, other.y + other.height / 2, {
		steps: 6,
	})
	await settled(page)
	await expect(rail(page)).toHaveCount(0)
})

test(`a right-click asks at once, and the rail is always against its row`, async ({
	page,
}) => {
	// Every row across the desk is asked, at some seventy points.
	test.slow()
	const faults: string[] = []
	const ways = new Set<string>()
	let rails = 0
	for (const y of [86, 186, 302, 418, 534, 650, 766, 852]) {
		for (let x = 30; x < VIEW.width; x += 157) {
			// Off every row, so the last rail lets go.
			await page.mouse.move(4, 4)
			await page.mouse.move(x, y)
			await page.mouse.click(x, y, { button: `right` })
			await settled(page)
			const got = await hanging(page)
			if (got === `no rail`) continue
			rails++
			if (got === `under` || got === `over`) ways.add(got)
			else faults.push(`${x},${y}: ${got}`)
		}
	}
	expect(faults).toEqual([])
	// It did look at rails, and at the bottom of the desk they turn over.
	expect(rails).toBeGreaterThan(20)
	expect([...ways].sort()).toEqual([`over`, `under`])
	await expect(page.locator(`key-fan`)).toHaveCount(0)
})

test(`at rest the keys hang a rail under the cursor row, and Tab asks for it at once`, async ({
	page,
}) => {
	await page.keyboard.press(`s`)
	await page.keyboard.press(`s`)
	await page.keyboard.press(`s`)
	await expect(rail(page)).toHaveCount(1)
	expect(await hanging(page)).toBe(`under`)

	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(0)
	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)
	await expect(rail(page)).toHaveCount(0)
})

test(`each hint is a button too, even on a rail the keys put out`, async ({
	page,
}) => {
	await page.keyboard.press(`s`)
	await page.keyboard.press(`s`)
	await expect(rail(page)).toHaveCount(1)
	await expect(world(page)).toHaveAttribute(`data-input`, `keys`)
	const flag = rail(page).locator(`button[aria-keyshortcuts="F"]`)
	await expect(flag).toHaveText(/flag/)
	const row = page.locator(`desk-row[data-cursor]`)
	const id = await row.getAttribute(`id`)
	const flagged = (await row.getAttribute(`data-flagged`)) !== null

	// The rail stays while the pointer heads for it, across the rows between.
	const box = await flag.boundingBox()
	if (box === null) throw new Error(`the hint has no box`)
	await page.mouse.move(box.x + box.width / 2 + 300, box.y + 260)
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
		steps: 12,
	})
	await expect(rail(page)).toHaveCount(1)
	await expect(world(page)).toHaveAttribute(`data-input`, `pointer`)
	await flag.click()
	// Flag turns the flag over, as F does.
	await expect(page.locator(`row-note[data-open]`)).toHaveText(
		flagged ? `unflagged` : `flagged`,
	)
	expect(await page.locator(`[id="${id}"]`).getAttribute(`data-flagged`)).toBe(
		flagged ? null : ``,
	)
	// The rail stays out, as it does for the key, and the keys stay with the desk.
	await expect(rail(page)).toHaveCount(1)
	await expect(world(page)).toBeFocused()

	// Turned away from it, the pointer has the cursor back.
	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(0)
	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(1)
	await page.mouse.move(4, 4, { steps: 8 })
	await expect(rail(page)).toHaveCount(0)
})

test(`the action rail's own story can be pressed from the pointer`, async ({
	page,
}) => {
	await page.goto(`/iframe.html?id=desktop--action-rail&viewMode=story`)
	await expect(rail(page)).toHaveCount(1)
	const read = rail(page).getByRole(`button`, { name: `read` })
	await expect(read).toHaveAttribute(`aria-keyshortcuts`, `R`)
	await read.click()
	await expect(page.locator(`row-note[data-open]`)).toHaveText(/marked/)
})

test(`the menu key asks for the cursor row's hints`, async ({ page }) => {
	await page.keyboard.press(`?`)
	await page.keyboard.press(`s`)
	await expect(rail(page)).toHaveCount(0)
	await page.keyboard.press(`ContextMenu`)
	await expect(rail(page)).toHaveCount(1)
	expect(await hanging(page)).toBe(`under`)
	await page.keyboard.press(`Escape`)
	await page.keyboard.press(`?`)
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
	await expect(rail(page)).toHaveCount(0)

	// Tab still asks.
	await page.keyboard.press(`Tab`)
	await expect(rail(page)).toHaveCount(1)
	await page.keyboard.press(`Escape`)

	await page.keyboard.press(`?`)
	await expect(world(page)).toHaveAttribute(`data-hints`, `on`)
})

test(`what is done to a row is said on that row, and nowhere else`, async ({
	page,
}) => {
	const note = page.locator(`row-note[data-open]`)
	await page.keyboard.press(`s`)
	await page.keyboard.press(`f`)
	await expect(note).toHaveText(`flagged`)
	// It lies on the upper edge of the cursor row, inside it from side to side.
	await expect
		.poll(async () => {
			const row = await page.locator(`desk-row[data-cursor]`).boundingBox()
			const box = await note.boundingBox()
			if (row === null || box === null) return `no box`
			const faults: string[] = []
			if (box.x < row.x - 1 || box.x + box.width > row.x + row.width + 1) {
				faults.push(`off the row's ends`)
			}
			if (box.y > row.y || box.y + box.height < row.y) {
				faults.push(`not on the row's upper edge`)
			}
			return faults.join(`, `)
		})
		.toBe(``)

	await page.keyboard.press(`z`)
	await expect(note).toHaveText(`undone`)
	await page.keyboard.press(`z`)
	await expect(note).toHaveText(`nothing to undo`)
	await page.keyboard.press(`Shift+Z`)
	await expect(note).toHaveText(`redone`)
	await page.keyboard.press(`Shift+Z`)
	await expect(note).toHaveText(`nothing to redo`)

	// The line at the bottom says where the cursor is, and carries no news.
	await expect(page.locator(`status-line output`)).toHaveCount(0)
})

test(`every key of a role works, not only the one that is shown`, async ({
	page,
}) => {
	const place = page.locator(`status-place`)
	await expect(place).toContainText(`1 of 36`)
	await page.keyboard.press(`Delete`)
	await expect(place).toContainText(`1 of 35`)
	await expect(page.locator(`row-note[data-open]`)).toHaveText(`deleted`)
	for (const [on, back] of [
		[`PageDown`, `PageUp`],
		[`]`, `[`],
		[`e`, `q`],
	] as const) {
		await page.keyboard.press(on)
		await expect(place).toContainText(`flagged`)
		await page.keyboard.press(back)
		await expect(place).toContainText(`inbox`)
	}
})
