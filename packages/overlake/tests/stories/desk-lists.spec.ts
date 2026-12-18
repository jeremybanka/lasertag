import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=experiments-desktop--lists-and-folds&viewMode=story&globals=skyShows:off;grain:off`

test.use({ viewport: { width: 1440, height: 900 } })

test.beforeEach(async ({ page }) => {
	await page.goto(STORY)
	await page.locator(`jump-list`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	// The sheet takes the keys to its first row when it arrives.
	await expect(stop(page, `Abbey Road`)).toBeFocused()
})

function stop(page: Page, name: string): Locator {
	return page.locator(`jump-list li[data-row="${name}"]`)
}
/** The letter in the index that Enter would go to. */
function lit(page: Page): Locator {
	return page.locator(`jump-grid li[aria-current="true"]`)
}
function indexOut(page: Page): Locator {
	return page.locator(`jump-list[data-open]`)
}
/** The letters whose groups are lying against the top of the list. */
function pinned(page: Page): Promise<string> {
	return page.locator(`jump-list list-scroll`).evaluate((scroller) => {
		const top = scroller.getBoundingClientRect().top
		return [...scroller.querySelectorAll(`section > button`)]
			.filter(
				(letter) => Math.abs(letter.getBoundingClientRect().top - top) < 1,
			)
			.map((letter) => letter.textContent)
			.join(``)
	})
}
function fold(page: Page, line: string): Locator {
	return page.locator(`desk-fold > button`, { hasText: line })
}
/** The question that is open, if one is. */
function question(page: Page): Locator {
	return page.locator(`desk-message dialog[open]`)
}
/** The pending column says back what has been done: how many, and the latest. */
function pending(page: Page, row: number): Locator {
	return page.locator(`form-column`).last().locator(`row-control`).nth(row)
}
function sheetButton(page: Page, name: string): Locator {
	return page.locator(`form-column`).last().locator(`button`, { hasText: name })
}
/** What a row has to say for itself, after its name and its control. */
function remark(page: Page, row: number): Locator {
	return page.locator(`form-column`).last().locator(`form-row > span`).nth(row)
}

test(`the list is one Tab stop that remembers its row`, async ({ page }) => {
	await expect(page.locator(`jump-list li[tabindex="0"]`)).toHaveCount(1)
	await page.keyboard.press(`s`)
	await page.keyboard.press(`s`)
	await expect(stop(page, `Anchor Street`)).toBeFocused()

	await page.keyboard.press(`Tab`)
	await expect(fold(page, `coast`)).toBeFocused()
	await page.keyboard.press(`Shift+Tab`)
	await expect(stop(page, `Anchor Street`)).toBeFocused()
	await expect(page.locator(`jump-list li[tabindex="0"]`)).toHaveCount(1)
})

test(`Q and E go a group back and a group on`, async ({ page }) => {
	await page.keyboard.press(`e`)
	await expect(stop(page, `Bay Terrace`)).toBeFocused()
	// The group's letter is at the top, in the margin.
	await expect.poll(() => pinned(page)).toBe(`b`)

	await page.keyboard.press(`q`)
	await expect(stop(page, `Abbey Road`)).toBeFocused()
	await expect.poll(() => pinned(page)).toBe(`a`)
})

test(`G brings out the index, where a letter is a place to go`, async ({
	page,
}) => {
	await page.keyboard.press(`g`)
	await expect(indexOut(page)).toHaveCount(1)
	await expect(lit(page)).toHaveText(`a`)

	// The arrows walk the tiles.
	await page.keyboard.press(`ArrowRight`)
	await expect(lit(page)).toHaveText(`b`)
	await page.keyboard.press(`ArrowDown`)
	await expect(lit(page)).toHaveText(`i`)

	// There is nothing under Q, so it is dim and goes nowhere.
	await expect(page.locator(`jump-grid li[aria-label="q"]`)).toHaveAttribute(
		`aria-disabled`,
		`true`,
	)
	await page.keyboard.press(`q`)
	await expect(indexOut(page)).toHaveCount(1)
	await expect(lit(page)).toHaveText(`i`)

	await page.keyboard.press(`t`)
	await expect(indexOut(page)).toHaveCount(0)
	await expect(stop(page, `Tannery`)).toBeFocused()

	// Escape puts the index away and leaves the cursor where it was.
	await page.keyboard.press(`g`)
	await expect(lit(page)).toHaveText(`t`)
	await page.keyboard.press(`Escape`)
	await expect(indexOut(page)).toHaveCount(0)
	await expect(stop(page, `Tannery`)).toBeFocused()

	// Enter goes to the lit letter, and the walk steps over the empty ones.
	await page.keyboard.press(`g`)
	await page.keyboard.press(`ArrowRight`)
	await expect(lit(page)).toHaveText(`v`)
	await page.keyboard.press(`Enter`)
	await expect(stop(page, `Viaduct`)).toBeFocused()
})

test(`a click on a letter in the margin brings out the index`, async ({
	page,
}) => {
	await page.locator(`jump-list section[data-group="c"] > button`).click()
	await expect(indexOut(page)).toHaveCount(1)
	await expect(lit(page)).toHaveText(`c`)

	await page.locator(`jump-grid li[aria-label="m"]`).click()
	await expect(indexOut(page)).toHaveCount(0)
	await expect(stop(page, `Market Cross`)).toBeFocused()
	await expect.poll(() => pinned(page)).toBe(`m`)

	// The same letter again puts it away.
	const letter = page.locator(`jump-list section[data-group="m"] > button`)
	await letter.click()
	await expect(indexOut(page)).toHaveCount(1)
	await letter.click()
	await expect(indexOut(page)).toHaveCount(0)
})

test(`X asks before a stop is closed; C cancels and V confirms`, async ({
	page,
}) => {
	const struck = page.locator(`jump-list li[data-struck]`)
	const answers = question(page).locator(`button`)

	await page.keyboard.press(`x`)
	await expect(question(page).locator(`h2`)).toHaveText(`Close Abbey Road?`)
	// The answers lie in the order of their keys: C to cancel, V to confirm.
	await expect(answers).toHaveCount(2)
	await expect(answers.nth(0).locator(`kbd`)).toHaveText(`c`)
	await expect(answers.nth(0).locator(`span`)).toHaveText(`keep it`)
	await expect(answers.nth(1).locator(`kbd`)).toHaveText(`v`)
	await expect(answers.nth(1).locator(`span`)).toHaveText(`close it`)
	// The keys start on confirm, and the arrows go between the two.
	await expect(answers.nth(1)).toBeFocused()
	await page.keyboard.press(`ArrowLeft`)
	await expect(answers.nth(0)).toBeFocused()

	// C cancels: nothing is struck, and the keys go back to the row.
	await page.keyboard.press(`c`)
	await expect(question(page)).toHaveCount(0)
	await expect(struck).toHaveCount(0)
	await expect(stop(page, `Abbey Road`)).toBeFocused()

	// V confirms, and the row says what was done to it.
	await page.keyboard.press(`x`)
	await expect(answers.nth(1)).toBeFocused()
	await page.keyboard.press(`v`)
	await expect(question(page)).toHaveCount(0)
	await expect(struck).toHaveCount(1)
	await expect(stop(page, `Abbey Road`).locator(`span`)).toHaveText(`closed`)
	await expect(pending(page, 0)).toHaveText(`1`)
	await expect(pending(page, 1)).toHaveText(`Abbey Road`)
	await expect(stop(page, `Abbey Road`)).toBeFocused()

	// A closed stop reopens without being asked about.
	await page.keyboard.press(`x`)
	await expect(struck).toHaveCount(0)
	await expect(stop(page, `Abbey Road`).locator(`span`)).toHaveText(`reopened`)

	// Enter gives the answer the keys are on, which is confirm.
	await page.keyboard.press(`x`)
	await expect(answers.nth(1)).toBeFocused()
	await page.keyboard.press(`Enter`)
	await expect(question(page)).toHaveCount(0)
	await expect(struck).toHaveCount(1)

	// Escape backs out.
	await page.keyboard.press(`s`)
	await expect(stop(page, `Alder Quay`)).toBeFocused()
	await page.keyboard.press(`x`)
	await expect(question(page).locator(`h2`)).toHaveText(`Close Alder Quay?`)
	await page.keyboard.press(`Escape`)
	await expect(question(page)).toHaveCount(0)
	await expect(struck).toHaveCount(1)
	await expect(stop(page, `Alder Quay`)).toBeFocused()
})

test(`a question hangs off the row it is about, and that row shows through it`, async ({
	page,
}) => {
	await page.keyboard.press(`e`)
	await expect(stop(page, `Bay Terrace`)).toBeFocused()
	await page.keyboard.press(`x`)
	await expect(question(page).locator(`h2`)).toHaveText(`Close Bay Terrace?`)
	await expect
		.poll(async () => {
			const row = await stop(page, `Bay Terrace`).boundingBox()
			const box = await question(page).boundingBox()
			const words = await question(page).locator(`h2`).boundingBox()
			if (row === null || box === null || words === null) return `no box`
			const faults: string[] = []
			if (Math.abs(box.x - row.x) > 1) faults.push(`not at the row's start`)
			if (Math.abs(box.y - row.y) > 1) faults.push(`not over the row`)
			if (box.width < row.width - 1) faults.push(`narrower than the row`)
			if (words.y < row.y + row.height - 1) faults.push(`words on the row`)
			return faults.join(`, `)
		})
		.toBe(``)
})

test(`a fold opens to the right, shuts to the left and keeps its rows out of the way`, async ({
	page,
}) => {
	const coast = fold(page, `coast`)
	const hill = fold(page, `hill`)
	await coast.focus()
	await expect(coast).toHaveAttribute(`aria-expanded`, `true`)
	await page.keyboard.press(`a`)
	await expect(coast).toHaveAttribute(`aria-expanded`, `false`)

	// The cursor steps over what a shut fold holds.
	await page.keyboard.press(`s`)
	await expect(hill).toBeFocused()
	await page.keyboard.press(`d`)
	await expect(hill).toHaveAttribute(`aria-expanded`, `true`)

	// Open, its rows are the next stops, and they answer the keys.
	await page.keyboard.press(`s`)
	const runs = page.locator(`form-choice[aria-label="hill runs"]`)
	await expect(runs).toBeFocused()
	await page.keyboard.press(`d`)
	await expect(runs.locator(`[aria-checked="true"]`)).toHaveText(`peaks`)
	// The heading says what is inside.
	await expect(hill.locator(`small`)).toContainText(`peaks`)

	await page.keyboard.press(`w`)
	await expect(hill).toBeFocused()
	await page.keyboard.press(`Enter`)
	await expect(hill).toHaveAttribute(`aria-expanded`, `false`)

	const ring = fold(page, `ring`)
	await ring.click()
	await expect(ring).toHaveAttribute(`aria-expanded`, `true`)
	await expect(
		page.locator(`form-choice[aria-label="ring runs"]`),
	).toBeVisible()
})

test(`publish and discard ask, or say there is nothing to do`, async ({
	page,
}) => {
	await sheetButton(page, `publish`).click()
	await expect(question(page).locator(`h2`)).toHaveText(`Nothing has changed`)
	await expect(question(page).locator(`button`)).toHaveCount(1)
	await page.keyboard.press(`v`)
	await expect(question(page)).toHaveCount(0)
	// With no answer that cancels, C puts it away all the same.
	await sheetButton(page, `discard`).click()
	await expect(question(page).locator(`h2`)).toHaveText(`Nothing has changed`)
	await page.keyboard.press(`c`)
	await expect(question(page)).toHaveCount(0)

	await stop(page, `Abbey Road`).focus()
	await page.keyboard.press(`x`)
	await expect(question(page).locator(`button`).nth(1)).toBeFocused()
	await page.keyboard.press(`v`)
	await expect(question(page)).toHaveCount(0)
	await expect(pending(page, 0)).toHaveText(`1`)

	await sheetButton(page, `publish`).click()
	await expect(question(page).locator(`h2`)).toHaveText(`Publish 1 change?`)
	await page.keyboard.press(`c`)
	await expect(question(page)).toHaveCount(0)
	await expect(pending(page, 0)).toHaveText(`1`)

	await sheetButton(page, `discard`).click()
	await expect(question(page).locator(`h2`)).toHaveText(`Discard 1 change?`)
	await page.keyboard.press(`v`)
	await expect(question(page)).toHaveCount(0)
	await expect(pending(page, 0)).toHaveText(`0`)
	// The row with the buttons says what they did.
	await expect(remark(page, 2)).toHaveText(`discarded 1 change`)
	await expect(page.locator(`jump-list li[data-struck]`)).toHaveCount(0)
})
