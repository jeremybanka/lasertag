import type { Locator, Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

/**
 * Where the keys go when a turnstile turns: forward, to the page that
 * arrives; back, to the control the page was left by. A feathered turn is
 * driven frame by frame, and gives the keys over when its last part stops.
 */

test.use({ viewport: { width: 480, height: 900 } })

const GLOBALS = `globals=skyShows:off;grain:off`

async function open(page: Page, id: string): Promise<void> {
	await page.goto(`/iframe.html?id=${id}&viewMode=story&${GLOBALS}`)
	await page.locator(`turnstile-view`).waitFor()
	await page.evaluate(async () => {
		await document.fonts.ready
	})
}

function row(page: Page, name: string): Locator {
	return page.locator(`list-row button`, { hasText: name })
}

function section(page: Page, key: string): Locator {
	return page.locator(`turnstile-view > section[data-page="${key}"]`)
}

function holdsKeys(locator: Locator): Promise<boolean> {
	return locator.evaluate((element) => element.contains(document.activeElement))
}

for (const id of [`navigation--turnstile`, `navigation--feathered-turnstile`]) {
	test(`${id}: forward to the page that arrives, back to the row it was left by`, async ({
		page,
	}) => {
		await open(page, id)
		// A feathered page brings its rows in one by one, hidden until then.
		await expect(row(page, `wi-fi`)).toBeVisible()
		await row(page, `wi-fi`).focus()
		await page.keyboard.press(`Enter`)
		await expect(section(page, `wifi`)).toHaveAttribute(`data-state`, `in`)
		await expect.poll(() => holdsKeys(section(page, `wifi`))).toBe(true)

		await section(page, `wifi`).getByRole(`button`, { name: `back` }).focus()
		await page.keyboard.press(`Enter`)
		await expect(section(page, `home`)).toHaveAttribute(`data-state`, `in`)
		await expect(row(page, `wi-fi`)).toBeFocused()
	})
}

test(`a tile opens its application and takes the keys back on return`, async ({
	page,
}) => {
	await open(page, `tiles--start`)
	const camera = page.locator(`start-tile button`, { hasText: `Camera` })
	// The tiles come in one by one too, and one that is hidden takes no keys.
	await expect(camera).toBeVisible()
	await camera.focus()
	await page.keyboard.press(`Enter`)
	const application = section(page, `application`)
	await expect(application).toHaveAttribute(`data-state`, `in`)
	await expect.poll(() => holdsKeys(application)).toBe(true)
	await application.getByRole(`button`, { name: `back` }).focus()
	await page.keyboard.press(`Enter`)
	await expect(camera).toBeFocused()
})

test(`a title too long for a phone is set smaller, not cut off`, async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 })
	await open(page, `navigation--turnstile`)
	await row(page, `ringtones + sounds`).click()
	const title = section(page, `sounds`).locator(`page-header > h1`)
	await expect(title).toBeVisible()
	const [text, screen] = await title.evaluate((heading) => {
		const range = document.createRange()
		range.selectNodeContents(heading)
		return [range.getBoundingClientRect().right, window.innerWidth]
	})
	expect(text).toBeLessThanOrEqual(screen ?? 0)
})
