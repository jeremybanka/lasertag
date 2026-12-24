import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

/** What is in the story's first skylight: a sum of its pixels. */
const picture = (page: Page): Promise<number> =>
	page.evaluate(() => {
		const canvas =
			document.querySelector<HTMLCanvasElement>(`sky-window canvas`)
		const context = canvas?.getContext(`2d`)
		if (!canvas || !context) return 0
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
		return data.reduce((sum, value, at) => (sum + value * (at + 1)) % 1e9, 0)
	})

test(`a skylight that is held still is drawn once, and moves when let go`, async ({
	page,
}) => {
	await page.emulateMedia({ reducedMotion: `no-preference` })
	await page.goto(`/iframe.html?id=skylights--column-of-sky&viewMode=story`)
	await page.evaluate(() => {
		document.body.dataset[`skyWindows`] = `still`
	})
	await page.locator(`sky-window canvas`).first().waitFor()
	await page.waitForTimeout(1500)
	const held = await picture(page)
	expect(held).toBeGreaterThan(0)
	await page.waitForTimeout(800)
	expect(await picture(page)).toBe(held)

	await page.evaluate(() => {
		document.body.dataset[`skyWindows`] = ``
	})
	await page.waitForTimeout(1500)
	expect(await picture(page)).not.toBe(held)
})
