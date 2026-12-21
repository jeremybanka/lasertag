/* cspell:ignore activedescendant */
import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

/**
 * What `overlake/foundations` brought to the components: modal pages, one
 * way to put a layer away, a menu that is a menu, focus that is not lost,
 * and on the desk a combobox that says which item is lit.
 */

test.use({ viewport: { width: 480, height: 900 } })

async function open(page: Page, id: string): Promise<void> {
	await page.goto(`/iframe.html?id=${id}&viewMode=story`)
	await page.evaluate(async () => {
		await document.fonts.ready
	})
}

function inert(locator: Locator): Promise<boolean> {
	return locator.evaluate((element) => element.closest(`[inert]`) !== null)
}

test(`a picker's page is modal, and gives the focus back when it goes`, async ({
	page,
}) => {
	await open(page, `controls--choice-set`)
	const picker = page.locator(`list-picker[data-mode="page"]`)
	const field = picker.locator(`picker-field > button`)
	const accent = page.locator(`list-picker:not([data-mode]) ul`)
	await field.click()
	await expect(picker).toHaveAttribute(`data-open`, ``)
	// The page behind takes no pointer and no keys, and does not scroll.
	expect(await inert(accent)).toBe(true)
	expect(
		await page.evaluate(() => document.documentElement.style.overflow),
	).toBe(`hidden`)
	await page.keyboard.press(`Escape`)
	await expect(picker).not.toHaveAttribute(`data-open`, ``)
	await expect(field).toBeFocused()
	expect(await inert(accent)).toBe(false)
	expect(
		await page.evaluate(() => document.documentElement.style.overflow),
	).toBe(``)
})

test(`a picker's sheet stands on a phone's bottom edge with the page in view, and a touch beside it leaves`, async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	for (const [story, picker] of [
		[`controls--date-entry`, `date-picker`],
		[`controls--alarm-entry`, `recurring-days-picker`],
		[`controls--choice-set`, `list-picker[data-mode="page"]`],
	] as const) {
		await open(page, story)
		const field = page.locator(`${picker} picker-field > button`).first()
		const before = await field.textContent()
		await field.click()
		const sheet = page.locator(`picker-page[data-open] > picker-sheet`)
		await expect(sheet).toBeVisible()
		// Once it has swung flat. It swings from its bottom edge, so that edge is
		// already down while the rest is still on its way: wait for the swing.
		await expect
			.poll(() =>
				sheet.evaluate((element) =>
					element
						.getAnimations()
						.every((swing) => swing.playState === `finished`),
				),
			)
			.toBe(true)
		const box = await sheet.boundingBox()
		expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBe(844)
		if (box === null) throw new Error(`no sheet`)
		expect(box.x).toBeGreaterThan(4)
		expect(box.x + box.width).toBeLessThan(386)
		expect(box.y).toBeGreaterThan(844 * 0.19)
		// All of it is one window onto the sky.
		await expect(sheet.locator(`sky-window`)).toHaveCount(1)
		const sky = await sheet.locator(`sky-window`).boundingBox()
		expect(Math.round(sky?.width ?? 0)).toBe(Math.round(box.width))
		expect(Math.round(sky?.height ?? 0)).toBe(Math.round(box.height))
		await page.mouse.click(195, 60)
		await expect(page.locator(`picker-page[data-open]`)).toHaveCount(0)
		expect(await field.textContent()).toBe(before)
		await expect(field).toBeFocused()
	}
})

test(`a message box stands on a phone's bottom edge, and hangs from a wide screen's top`, async ({
	page,
}) => {
	for (const [width, height, edge] of [
		[390, 844, `bottom`],
		[1200, 900, `top`],
	] as const) {
		await page.setViewportSize({ width, height })
		await open(page, `feedback--message-boxes`)
		await page
			.locator(`push-button button`, { hasText: `delete thread` })
			.click()
		const dialog = page.locator(`message-box dialog[open]`)
		await expect
			.poll(async () => {
				const box = await dialog.boundingBox()
				if (box === null) return -1
				return Math.round(edge === `top` ? box.y : box.y + box.height)
			})
			.toBe(edge === `top` ? 0 : height)
	}
})

test(`typing on a picker's page goes to the item it begins`, async ({
	page,
}) => {
	await open(page, `controls--choice-set`)
	const picker = page.locator(`list-picker[data-mode="page"]`)
	await picker.locator(`picker-field > button`).click()
	const item = (name: string): Locator =>
		picker.locator(`picker-page li`, { hasText: name })
	await expect(item(`Afro Funk`)).toBeFocused()
	await page.keyboard.press(`m`)
	await expect(item(`Marimba`)).toBeFocused()
	// After a pause a letter begins a new search.
	await page.waitForTimeout(1100)
	await page.keyboard.press(`c`)
	await expect(item(`Clock Tower`)).toBeFocused()
	// The same letter again goes on to the next that begins with it.
	await page.keyboard.press(`c`)
	await expect(item(`Cymbal Crash`)).toBeFocused()
})

test(`Enter on a list sheet's cancel button goes back with nothing changed`, async ({
	page,
}) => {
	await open(page, `controls--choice-set`)
	const picker = page.locator(`list-picker[data-mode="page"]`)
	const field = picker.locator(`picker-field > button`)
	const before = await field.textContent()
	await field.click()
	await expect(picker).toHaveAttribute(`data-open`, ``)
	await picker.getByRole(`button`, { name: `cancel` }).focus()
	await page.keyboard.press(`Enter`)
	await expect(picker).not.toHaveAttribute(`data-open`, ``)
	expect(await field.textContent()).toBe(before)
})

test(`Enter on the page's cancel button cancels`, async ({ page }) => {
	await open(page, `controls--date-entry`)
	const field = page.locator(`date-picker picker-field > button`).first()
	const before = await field.textContent()
	await field.click()
	const wheel = page.locator(`picker-page[data-open] ol[tabindex]`).first()
	await expect(wheel).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await page
		.locator(`picker-page[data-open] footer button[aria-label="cancel"]`)
		.focus()
	await page.keyboard.press(`Enter`)
	await expect(page.locator(`picker-page[data-open]`)).toHaveCount(0)
	await expect(field).toHaveText(before ?? ``)
})

test(`Escape lowers the application bar and the focus goes back to the ellipsis`, async ({
	page,
}) => {
	await open(page, `navigation--application-bar`)
	const bar = page.locator(`app-bar`)
	const more = bar.locator(`button[aria-label="More"]`)
	await more.click()
	await expect(bar).toHaveAttribute(`data-open`, ``)
	await bar.locator(`menu button`, { hasText: `folders` }).focus()
	await page.keyboard.press(`Escape`)
	await expect(bar).not.toHaveAttribute(`data-open`, ``)
	await expect(more).toBeFocused()
	// And a touch elsewhere lowers it too.
	await more.click()
	await expect(bar).toHaveAttribute(`data-open`, ``)
	await page.locator(`page-header`).click()
	await expect(bar).not.toHaveAttribute(`data-open`, ``)
})

test(`the application bar runs off the bottom and stands in from the sides`, async ({
	page,
}) => {
	await open(page, `navigation--application-bar`)
	// The story frames a phone, and the bar is fixed to that.
	const phone = await page.locator(`demo-phone`).boundingBox()
	const bar = await page.locator(`app-bar`).boundingBox()
	if (phone === null || bar === null) throw new Error(`Nothing to measure`)
	const left = bar.x - phone.x
	const right = phone.x + phone.width - (bar.x + bar.width)
	expect(left).toBeGreaterThan(8)
	expect(right).toBeCloseTo(left, 0)
	expect(bar.y + bar.height).toBeCloseTo(phone.y + phone.height, 0)
})

test(`the context menu is a menu: the arrows walk it and come round`, async ({
	page,
}) => {
	await open(page, `feedback--context-menus`)
	const target = page.locator(`menu-target`).nth(1)
	await target.click({ button: `right` })
	const menu = page.locator(`context-menu dialog[open] [role="menu"]`)
	await expect(menu).toHaveCount(1)
	const item = (name: string): Locator =>
		menu.locator(`[role="menuitem"]`, { hasText: name })
	await expect(item(`pin to start`)).toBeFocused()
	// It lines up with what it is for, and leaves it in view.
	const row = await target.boundingBox()
	const sheet = await page.locator(`context-menu dialog[open]`).boundingBox()
	expect(Math.abs((sheet?.x ?? 0) - (row?.x ?? 99))).toBeLessThanOrEqual(1)
	expect(
		(sheet?.y ?? 0) >= (row?.y ?? 0) + (row?.height ?? 0) - 1 ||
			(sheet?.y ?? 0) + (sheet?.height ?? 0) <= (row?.y ?? 0) + 1,
	).toBe(true)
	// `edit` is disabled here, so the cursor passes over it.
	await page.keyboard.press(`ArrowDown`)
	await expect(item(`delete`)).toBeFocused()
	await page.keyboard.press(`ArrowDown`)
	await expect(item(`pin to start`)).toBeFocused()
	await page.keyboard.press(`End`)
	await expect(item(`delete`)).toBeFocused()
	await page.keyboard.press(`p`)
	await expect(item(`pin to start`)).toBeFocused()
	await page.keyboard.press(`Escape`)
	await expect(page.locator(`context-menu dialog[open]`)).toHaveCount(0)
	// A press beside the menu folds it as well.
	await target.click({ button: `right` })
	await expect(menu).toHaveCount(1)
	await page.mouse.click(470, 890)
	await expect(page.locator(`context-menu dialog[open]`)).toHaveCount(0)
})

test(`the message box closes once it has swivelled away`, async ({ page }) => {
	await open(page, `feedback--message-boxes`)
	await page.locator(`push-button button`, { hasText: `delete thread` }).click()
	const dialog = page.locator(`message-box dialog`).first()
	await expect(dialog).toHaveAttribute(`data-state`, `open`)
	await page.keyboard.press(`Escape`)
	await expect(dialog).toHaveAttribute(`data-state`, `closed`)
	await expect(page.locator(`message-box dialog[open]`)).toHaveCount(0)
	await expect(
		page.locator(`text-block`, { hasText: `Last answer` }),
	).toHaveText(/dismissed/)
})

test(`a turn of the turnstile takes the keys to the page that arrives`, async ({
	page,
}) => {
	await open(page, `navigation--turnstile`)
	const row = page.locator(`list-row button`, { hasText: `ringtones + sounds` })
	await row.focus()
	await page.keyboard.press(`Enter`)
	const arrived = page.locator(`turnstile-view > section[data-page="sounds"]`)
	await expect(arrived).toHaveAttribute(`data-state`, `in`)
	await expect
		.poll(() =>
			arrived.evaluate((section) => section.contains(document.activeElement)),
		)
		.toBe(true)
})

test(`a pivot dragged a third of its width turns; less goes back`, async ({
	page,
}) => {
	await open(page, `navigation--pivot`)
	const tab = (name: string): Locator =>
		page.getByRole(`tab`, { name, exact: true, includeHidden: true })
	await expect(tab(`all`)).toHaveAttribute(`aria-selected`, `true`)
	const box = await page.locator(`pivot-view > main`).boundingBox()
	if (box === null) throw new Error(`the pivot has no box`)
	const y = box.y + box.height / 2
	const drag = async (from: number, to: number): Promise<void> => {
		await page.mouse.move(from, y)
		await page.mouse.down()
		// Slowly enough that it is a drag and not a flick.
		for (let step = 1; step <= 10; step++) {
			await page.mouse.move(from + ((to - from) * step) / 10, y)
			await page.waitForTimeout(20)
		}
		await page.waitForTimeout(150)
		await page.mouse.up()
	}
	await drag(box.x + box.width * 0.8, box.x + box.width * 0.7)
	await page.waitForTimeout(300)
	await expect(tab(`all`)).toHaveAttribute(`aria-selected`, `true`)
	await drag(box.x + box.width * 0.8, box.x + box.width * 0.3)
	await expect(tab(`unread`)).toHaveAttribute(`aria-selected`, `true`)
})

test(`the desk's picker announces the item it has lit, and the pointer lights it`, async ({
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 900 })
	await open(page, `desktop--control-set`)
	const field = page.locator(`form-picker input`).first()
	await field.click()
	await page.keyboard.type(`har`)
	await page.keyboard.press(`ArrowDown`)
	const lit = page.locator(`form-picker[data-open] li[aria-selected="true"]`)
	await expect(lit).toHaveText(`Harbour West`)
	const id = await lit.getAttribute(`id`)
	expect(id).toBeTruthy()
	await expect(field).toHaveAttribute(`aria-activedescendant`, id ?? ``)
	const first = page.locator(`form-picker[data-open] li`).first()
	const box = await first.boundingBox()
	if (box === null) throw new Error(`no list`)
	await page.mouse.move(box.x + 10, box.y + box.height / 2)
	await page.mouse.move(box.x + 20, box.y + box.height / 2)
	await expect(first).toHaveAttribute(`aria-selected`, `true`)
	await page.keyboard.press(`Escape`)
	await expect(field).not.toHaveAttribute(`aria-activedescendant`, /./)
})

test(`a desk gutter dragged sideways widens one column at its neighbor's cost`, async ({
	page,
}) => {
	await page.setViewportSize({ width: 1440, height: 900 })
	await open(page, `desktop--desk`)
	await page.locator(`desk-row`).first().hover({ trial: true })
	const columns = page.locator(`desk-space[data-current] desk-column`)
	const widths = (): Promise<number[]> =>
		columns.evaluateAll((all) =>
			all.map((column) => Math.round(column.getBoundingClientRect().width)),
		)
	const before = await widths()
	const gutter = page.locator(`desk-space[data-current] desk-gutter`).first()
	const box = await gutter.boundingBox()
	if (box === null) throw new Error(`no gutter`)
	const x = box.x + box.width / 2
	const y = box.y + box.height / 2
	await page.mouse.move(x, y)
	await page.mouse.down()
	await page.mouse.move(x + 40, y, { steps: 6 })
	const after = await widths()
	// The first column took the forty pixels from the second; the rest kept theirs.
	expect(Math.abs((after[0] ?? 0) - (before[0] ?? 0) - 40)).toBeLessThanOrEqual(
		2,
	)
	expect(Math.abs((before[1] ?? 0) - (after[1] ?? 0) - 40)).toBeLessThanOrEqual(
		2,
	)
	expect(after.slice(2)).toEqual(before.slice(2))
	// Pulled much further it stops, while the second can still be read.
	await page.mouse.move(x + 300, y, { steps: 6 })
	await page.mouse.up()
	const last = await widths()
	expect(last[1]).toBe(288)
	expect(last.slice(2)).toEqual(before.slice(2))
})
