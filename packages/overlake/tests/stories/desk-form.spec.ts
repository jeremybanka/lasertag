import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// Timed input, so the sky is off: drawing it without a graphics card takes
// frames from the gestures. The foundations' tests keep it on.
const STORY = `/iframe.html?id=desktop--control-set&viewMode=story&globals=skyShows:off;grain:off`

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
/** A number field: an exact figure is typed or stepped, never slid to. */
function seats(page: Page): Locator {
	return page.locator(`input[name="seats"]`)
}
/** The one slider, for a quantity nobody needs to the unit. */
function chime(page: Page): Locator {
	return page.locator(`input[name="chime"]`)
}
/** The review column says back what the form holds: route, out, back, seats. */
function review(page: Page, row: number): Locator {
	return page.locator(`sheet-column`).nth(2).locator(`row-control`).nth(row)
}
function stops(page: Page): Locator {
	return page.locator(`picker-input[data-open] li`)
}
function calendar(page: Page): Locator {
	return page.locator(`date-input[data-open] date-grid`)
}
/** What the row with the buttons has to say about what they did. */
function booking(page: Page): Locator {
	return page.locator(`sheet-column`).nth(2).locator(`form-row > span`).last()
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
	await expect(page.locator(`picker-input[data-open]`)).toHaveCount(0)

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
	await expect(page.locator(`date-input[data-open]`)).toHaveCount(0)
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
	await expect(page.locator(`date-input[data-open]`)).toHaveCount(0)
	await page.keyboard.type(`20270231`)
	await expect(review(page, 1)).toHaveText(`2027-02-28`)
})

test(`choice, number, slider, check and switch answer the keys`, async ({
	page,
}) => {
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
	await page.keyboard.press(`ArrowUp`)
	await expect(seats(page)).toHaveValue(`5`)
	await page.keyboard.press(`a`)
	await expect(seats(page)).toHaveValue(`4`)
	await expect(review(page, 3)).toHaveText(`4 quiet`)
	// A figure typed is the figure, and one out of range is pulled back in.
	await seats(page).selectText()
	await page.keyboard.type(`7`)
	await page.keyboard.press(`Enter`)
	await expect(review(page, 3)).toHaveText(`7 quiet`)
	await page.keyboard.type(`40`)
	await page.keyboard.press(`Enter`)
	await expect(seats(page)).toHaveValue(`8`)
	// The letters that walk the form still walk it from a figure.
	await page.keyboard.press(`w`)
	await expect(seats(page)).not.toBeFocused()
	await expect(seats(page)).toHaveValue(`8`)

	await chime(page).focus()
	await page.keyboard.press(`l`)
	await expect(chime(page)).toHaveValue(`7`)
	await page.keyboard.press(`ArrowRight`)
	await expect(chime(page)).toHaveValue(`8`)
	await page.keyboard.press(`a`)
	await expect(chime(page)).toHaveValue(`7`)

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

test(`a chord is the browser's, and changes nothing on the form`, async ({
	page,
}) => {
	const delays = page.locator(`input[name="delays"]`)
	const chosen = fare(page).locator(`[aria-checked="true"]`)
	for (const chord of [`Control+a`, `Control+d`, `Meta+a`]) {
		await seats(page).focus()
		await page.keyboard.press(chord)
		await expect(seats(page)).toHaveValue(`2`)
		await fare(page).focus()
		await page.keyboard.press(chord)
		await expect(chosen).toHaveText(`standard`)
		await delays.focus()
		await page.keyboard.press(chord)
		await expect(delays).toBeChecked()
		await chime(page).focus()
		await page.keyboard.press(chord)
		await expect(chime(page)).toHaveValue(`6`)
	}
})

test(`fingers on a trackpad carry a slider as far as they go`, async ({
	page,
}) => {
	const swipe = (deltaY: number): Promise<void> =>
		page.locator(`form-slider`).evaluate((slider, by) => {
			for (let sent = 0; sent < 20; sent++) {
				slider.dispatchEvent(
					new WheelEvent(`wheel`, { deltaY: by, cancelable: true }),
				)
			}
		}, deltaY)
	// Eighty pixels, a third of the way along a slider of ten.
	await swipe(4)
	await expect(chime(page)).toHaveValue(`3`)
	await page.waitForTimeout(200)
	await swipe(-4)
	await expect(chime(page)).toHaveValue(`6`)
})

test(`the wheel steps a slider and turns the calendar's month`, async ({
	page,
}) => {
	await chime(page).hover()
	await page.mouse.wheel(0, -100)
	await expect(chime(page)).toHaveValue(`7`)
	await page.mouse.wheel(0, -100)
	await expect(chime(page)).toHaveValue(`8`)
	await page.mouse.wheel(0, 100)
	await expect(chime(page)).toHaveValue(`7`)

	await returning(page).click()
	await expect(calendar(page)).toBeVisible()
	await calendar(page).hover()
	await page.mouse.wheel(0, 100)
	await expect(review(page, 2)).toHaveText(`2027-01-18`)

	// A click on a day takes it and puts the calendar away.
	await calendar(page).locator(`li[aria-label="2027-01-20"]`).click()
	await expect(review(page, 2)).toHaveText(`2027-01-20`)
	await expect(page.locator(`date-input[data-open]`)).toHaveCount(0)
})

test(`the pointer picks a stop, flips a switch, makes a choice and books`, async ({
	page,
}) => {
	await to(page).click()
	await expect(stops(page)).toHaveCount(8)
	const third = (await stops(page).nth(2).textContent()) ?? ``
	await stops(page).nth(2).click()
	await expect(to(page)).toHaveValue(third)
	await expect(page.locator(`picker-input[data-open]`)).toHaveCount(0)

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

test(`a narrow window folds the form to one column, and the keys cross to the next`, async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 })
	const columns = page.locator(`sheet-column`)
	const names = page.locator(`form-sheet > sheet-head > nav > button`)
	await expect(columns.nth(0)).toBeVisible()
	await expect(columns.nth(1)).toBeHidden()
	await expect(names).toHaveCount(3)
	await expect(names.nth(0)).toHaveAttribute(`aria-current`, `true`)
	// Nothing is reached by scrolling sideways.
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth,
		),
	).toBe(true)

	// A press on a column's name turns to it, and its first control has the keys.
	await names.nth(1).click()
	await expect(columns.nth(1)).toBeVisible()
	await expect(columns.nth(0)).toBeHidden()
	await expect(
		columns.nth(1).locator(`[data-stop]:not(:disabled)`).first(),
	).toBeFocused()

	// A step back past the first control is the last one of the column before.
	await page.keyboard.press(`Shift+Tab`)
	await expect(columns.nth(0)).toBeVisible()
	await expect(
		columns.nth(0).locator(`[data-stop]:not(:disabled)`).last(),
	).toBeFocused()
	await page.keyboard.press(`Tab`)
	await expect(columns.nth(1)).toBeVisible()
})

test(`a window with room for two shows two columns, and the keys slide the pair along`, async ({
	page,
}) => {
	await page.setViewportSize({ width: 834, height: 1100 })
	const columns = page.locator(`sheet-column`)
	const names = page.locator(`form-sheet > sheet-head > nav > button`)
	await expect(columns.nth(0)).toBeVisible()
	await expect(columns.nth(1)).toBeVisible()
	await expect(columns.nth(2)).toBeHidden()
	// Both columns in view are named in full ink; the one turned to is marked.
	await expect(names.nth(1)).toHaveAttribute(`data-shown`, ``)
	await expect(names.nth(0)).toHaveAttribute(`aria-current`, `true`)
	for (const index of [0, 1]) {
		const box = await columns.nth(index).boundingBox()
		expect(box?.width).toBeGreaterThanOrEqual(320)
	}

	// The keys go down the first column into the second, which is then the
	// one turned to, and past the last of it to the third: the pair moves on.
	await columns.nth(1).locator(`[data-stop]:not(:disabled)`).last().focus()
	await expect(names.nth(1)).toHaveAttribute(`aria-current`, `true`)
	await expect(columns.nth(0)).toBeVisible()
	await page.keyboard.press(`ArrowDown`)
	await expect(columns.nth(2)).toBeVisible()
	await expect(columns.nth(1)).toBeVisible()
	await expect(columns.nth(0)).toBeHidden()
	await expect(
		columns.nth(2).locator(`[data-stop]:not(:disabled)`).first(),
	).toBeFocused()

	// A press on the first column's name brings the pair back.
	await names.nth(0).click()
	await expect(columns.nth(0)).toBeVisible()
	await expect(columns.nth(1)).toBeVisible()
	await expect(
		columns.nth(0).locator(`[data-stop]:not(:disabled)`).first(),
	).toBeFocused()
})

test(`a field says what is wrong with it, and what cannot be changed is skipped`, async ({
	page,
}) => {
	const card = page.locator(`input[name="card"]`)
	await expect(card).toHaveAttribute(`aria-invalid`, `true`)
	await expect(page.getByRole(`alert`)).toHaveText(`sixteen digits`)
	await card.fill(`9930 2204 1877 0031`)
	await expect(card).not.toHaveAttribute(`aria-invalid`, `true`)
	await expect(page.getByRole(`alert`)).toHaveCount(0)
	await expect(page.locator(`input[name="coach"]`)).toBeDisabled()
	await expect(page.locator(`input[name="bicycle"]`)).toBeDisabled()
	await expect(page.locator(`input[name="strikes"]`)).toBeDisabled()
})

test(`one swipe over the calendar turns one month, however long it coasts`, async ({
	page,
}) => {
	await leaving(page).focus()
	await page.keyboard.press(`Enter`)
	await expect(calendar(page)).toBeVisible()
	await calendar(page).evaluate(async (grid) => {
		for (let at = 0; at < 30; at++) {
			grid.dispatchEvent(
				new WheelEvent(`wheel`, {
					deltaY: Math.max(1, 14 - at / 2),
					bubbles: true,
					cancelable: true,
				}),
			)
			await new Promise((resolve) => requestAnimationFrame(resolve))
		}
	})
	await expect(review(page, 1)).toHaveText(`2027-01-04`)
	// It is over once the fingers are still, and a click of a wheel is another.
	await page.waitForTimeout(400)
	await expect(review(page, 1)).toHaveText(`2027-01-04`)
	await calendar(page).hover()
	await page.mouse.wheel(0, 100)
	await expect(review(page, 1)).toHaveText(`2027-02-04`)
})
