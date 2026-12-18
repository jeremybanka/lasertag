import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=experiments-desktop--control-set&viewMode=story&globals=skyShows:off;grain:off`

test.use({ viewport: { width: 1440, height: 900 } })

test.beforeEach(async ({ page }) => {
	// The calendar marks today, and `t` goes to it.
	await page.clock.setFixedTime(new Date(`2026-12-04T12:00:00`))
	await page.goto(STORY)
	await page.locator(`form-sheet`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
	// The sheet takes the keys to its first control when it arrives.
	await expect(from(page)).toBeFocused()
})

function from(page: Page): Locator {
	return page.locator(`input[name="from"]`)
}
function to(page: Page): Locator {
	return page.locator(`input[name="to"]`)
}
function leaving(page: Page): Locator {
	return page.locator(`date-field`).nth(0)
}
function returning(page: Page): Locator {
	return page.locator(`date-field`).nth(1)
}
function fare(page: Page): Locator {
	return page.locator(`form-choice[aria-label="Fare"]`)
}
function seats(page: Page): Locator {
	return page.locator(`input[name="seats"]`)
}
/** The review column says back what the form holds: route, out, back, seats. */
function review(page: Page, row: number): Locator {
	return page.locator(`form-column`).nth(2).locator(`row-control`).nth(row)
}
function stops(page: Page): Locator {
	return page.locator(`form-picker[data-open] li`)
}
function calendar(page: Page): Locator {
	return page.locator(`form-date[data-open] date-grid`)
}
/** What the row with the buttons has to say about what they did. */
function booking(page: Page): Locator {
	return page.locator(`form-column`).nth(2).locator(`form-row > span`).last()
}

test(`W and S, J and K and the arrows walk the controls`, async ({ page }) => {
	await page.keyboard.press(`ArrowDown`)
	await expect(to(page)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(leaving(page)).toBeFocused()
	await page.keyboard.press(`j`)
	await expect(returning(page)).toBeFocused()
	await page.keyboard.press(`s`)
	await expect(fare(page)).toBeFocused()
	await page.keyboard.press(`k`)
	await expect(returning(page)).toBeFocused()
	await page.keyboard.press(`w`)
	await expect(leaving(page)).toBeFocused()
	await page.keyboard.press(`ArrowUp`)
	await page.keyboard.press(`ArrowUp`)
	await expect(from(page)).toBeFocused()

	// In a field that takes typing, a letter is a letter.
	await page.keyboard.press(`s`)
	await expect(from(page)).toBeFocused()
	await expect(from(page)).toHaveValue(/s/)
})

test(`typing narrows the picker, the arrows walk it and Enter takes a stop`, async ({
	page,
}) => {
	await page.keyboard.press(`ArrowDown`)
	await expect(to(page)).toBeFocused()

	await page.keyboard.type(`li`)
	await expect(stops(page)).toHaveCount(1)
	await expect(stops(page)).toHaveText(`Lisbon`)
	await expect(stops(page)).toHaveAttribute(`aria-selected`, `true`)
	await page.keyboard.press(`Enter`)
	await expect(to(page)).toHaveValue(`Lisbon`)
	await expect(review(page, 0)).toHaveText(`Harbour East to Lisbon`)
	await expect(page.locator(`form-picker[data-open]`)).toHaveCount(0)

	// Typing over what is there starts the list again.
	await to(page).selectText()
	await page.keyboard.type(`h`)
	await expect(stops(page).nth(1)).toBeVisible()
	const second = (await stops(page).nth(1).textContent()) ?? ``
	await page.keyboard.press(`ArrowDown`)
	await expect(stops(page).nth(1)).toHaveAttribute(`aria-selected`, `true`)
	await page.keyboard.press(`Enter`)
	await expect(to(page)).toHaveValue(second)
})

test(`the calendar is walked, turned and sent to today from the keys`, async ({
	page,
}) => {
	await leaving(page).focus()
	await page.keyboard.press(`Enter`)
	await expect(calendar(page)).toBeVisible()
	await expect(calendar(page).locator(`li[data-today]`)).toHaveAttribute(
		`aria-label`,
		`2026-12-04`,
	)

	const out = review(page, 1)
	await page.keyboard.press(`d`)
	await expect(out).toHaveText(`2026-12-05`)
	await page.keyboard.press(`s`)
	await expect(out).toHaveText(`2026-12-12`)
	await page.keyboard.press(`e`)
	await expect(out).toHaveText(`2027-01-12`)
	await page.keyboard.press(`Shift+Q`)
	await expect(out).toHaveText(`2026-01-12`)
	await page.keyboard.press(`t`)
	await expect(out).toHaveText(`2026-12-04`)
	await page.keyboard.press(`k`)
	await expect(out).toHaveText(`2026-11-27`)
	await page.keyboard.press(`ArrowLeft`)
	await expect(out).toHaveText(`2026-11-26`)
	await page.keyboard.press(`]`)
	await expect(out).toHaveText(`2026-12-26`)
	await expect(calendar(page).locator(`li[aria-pressed="true"]`)).toHaveText(
		`26`,
	)

	// Escape comes out, and the keys are the form's again.
	await page.keyboard.press(`Escape`)
	await expect(page.locator(`form-date[data-open]`)).toHaveCount(0)
	await expect(leaving(page)).toBeFocused()
	await page.keyboard.press(`j`)
	await expect(returning(page)).toBeFocused()
})

test(`eight digits typed into the date field are the date`, async ({
	page,
}) => {
	await leaving(page).focus()
	await page.keyboard.press(`Enter`)
	await expect(calendar(page)).toBeVisible()

	// Half typed: the figures stand in the field, and the date is not changed.
	await page.keyboard.type(`2027`)
	await expect(leaving(page).locator(`b`)).toHaveText(`2027-`)
	await expect(leaving(page).locator(`i`)).toHaveText(`12-04`)
	await expect(review(page, 1)).toHaveText(`2026-12-04`)
	await page.keyboard.type(`0315`)
	await expect(review(page, 1)).toHaveText(`2027-03-15`)

	// A digit opens the field by itself, and a day that does not exist is
	// pulled back to one that does.
	await page.keyboard.press(`Escape`)
	await expect(page.locator(`form-date[data-open]`)).toHaveCount(0)
	await page.keyboard.type(`20270231`)
	await expect(review(page, 1)).toHaveText(`2027-02-28`)
})

test(`choice, slider, check and switch answer the keys`, async ({ page }) => {
	const chosen = fare(page).locator(`[aria-checked="true"]`)
	await fare(page).focus()
	await page.keyboard.press(`l`)
	await expect(chosen).toHaveText(`quiet`)
	await page.keyboard.press(`d`)
	await expect(chosen).toHaveText(`first`)
	// There is nothing past the last one.
	await page.keyboard.press(`d`)
	await expect(chosen).toHaveText(`first`)
	await page.keyboard.press(`ArrowLeft`)
	await expect(chosen).toHaveText(`quiet`)

	await seats(page).focus()
	await page.keyboard.press(`l`)
	await page.keyboard.press(`l`)
	await expect(seats(page)).toHaveValue(`4`)
	await page.keyboard.press(`ArrowRight`)
	await expect(seats(page)).toHaveValue(`5`)
	await page.keyboard.press(`a`)
	await expect(seats(page)).toHaveValue(`4`)
	await expect(review(page, 3)).toHaveText(`4 quiet`)

	const flexible = page.locator(`input[name="flexible"]`)
	await flexible.focus()
	await expect(flexible).toBeChecked()
	await page.keyboard.press(`Space`)
	await expect(flexible).not.toBeChecked()

	const delays = page.locator(`input[name="delays"]`)
	await delays.focus()
	await page.keyboard.press(`a`)
	await expect(delays).not.toBeChecked()
	await page.keyboard.press(`Space`)
	await expect(delays).toBeChecked()
	await page.keyboard.press(`d`)
	await expect(delays).toBeChecked()
})

test(`the wheel steps a slider and turns the calendar's month`, async ({
	page,
}) => {
	await seats(page).hover()
	await page.mouse.wheel(0, -100)
	await expect(seats(page)).toHaveValue(`3`)
	await page.mouse.wheel(0, -100)
	await expect(seats(page)).toHaveValue(`4`)
	await page.mouse.wheel(0, 100)
	await expect(seats(page)).toHaveValue(`3`)

	await returning(page).click()
	await expect(calendar(page)).toBeVisible()
	await calendar(page).hover()
	await page.mouse.wheel(0, 100)
	await expect(review(page, 2)).toHaveText(`2027-01-18`)

	// A click on a day takes it and puts the calendar away.
	await calendar(page).locator(`li[aria-label="2027-01-20"]`).click()
	await expect(review(page, 2)).toHaveText(`2027-01-20`)
	await expect(page.locator(`form-date[data-open]`)).toHaveCount(0)
})

test(`the pointer picks a stop, flips a switch, makes a choice and books`, async ({
	page,
}) => {
	await to(page).click()
	await expect(stops(page)).toHaveCount(8)
	const third = (await stops(page).nth(2).textContent()) ?? ``
	await stops(page).nth(2).click()
	await expect(to(page)).toHaveValue(third)
	await expect(page.locator(`form-picker[data-open]`)).toHaveCount(0)

	const platforms = page.locator(`input[name="platforms"]`)
	await expect(platforms).not.toBeChecked()
	await platforms.click()
	await expect(platforms).toBeChecked()

	const sendBy = page.locator(`form-choice[aria-label="Send by"]`)
	await sendBy.locator(`button`, { hasText: `both` }).click()
	await expect(sendBy.locator(`[aria-checked="true"]`)).toHaveText(`both`)

	await page.locator(`form-button button`, { hasText: `book` }).click()
	// The form says so beside the button, under the trip it has read back.
	await expect(review(page, 0)).toHaveText(`Harbour East to ${third}`)
	await expect(booking(page)).toHaveText(`booked`)

	await page.locator(`form-button button`, { hasText: `discard` }).click()
	await expect(booking(page)).toHaveText(`discarded`)
	await expect(to(page)).toHaveValue(`Kyoto`)
})
