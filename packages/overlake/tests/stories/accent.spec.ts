import { expect, test } from "@playwright/test"

const STORY = `/iframe.html?id=controls--accent-entry&viewMode=story`

test.describe(`the accent`, () => {
	test(`is the moon's, then the one chosen, and is kept`, async ({ page }) => {
		await page.goto(STORY)
		const root = page.locator(`html`)
		await expect(page.getByRole(`radio`, { name: `moon` })).toBeChecked()
		await expect(root).toHaveAttribute(
			`data-accent`,
			/^(?:nigredo|albedo|citrinitas|rubedo)$/,
		)
		await page.getByRole(`radio`, { name: `teal` }).check()
		await expect(root).toHaveAttribute(`data-accent`, `teal`)
		await page.reload()
		await expect(page.getByRole(`radio`, { name: `teal` })).toBeChecked()
		await expect(root).toHaveAttribute(`data-accent`, `teal`)
		// None is a choice like any other, and the arrows go from one to the next.
		await page.getByRole(`radio`, { name: `moon` }).check()
		await page.keyboard.press(`ArrowRight`)
		await expect(root).toHaveAttribute(`data-accent`, `none`)
	})

	test(`is on the controls as soon as it is chosen`, async ({ page }) => {
		await page.goto(`${STORY}&globals=weather:clear;daypart:day`)
		const button = page.locator(`push-button[data-variant="accent"] > button`)
		const swatch = page.locator(`label[data-choice="green"] > swatch-face`)
		const fill = (at: typeof button) =>
			at.evaluate((element) => getComputedStyle(element).backgroundColor)
		await page.getByRole(`radio`, { name: `green` }).check()
		expect(await fill(button)).toBe(await fill(swatch))
	})

	test(`has no red to choose`, async ({ page }) => {
		await page.goto(STORY)
		await expect(page.getByRole(`radio`, { name: `pink` })).toBeVisible()
		await expect(page.getByRole(`radio`, { name: `red` })).toHaveCount(0)
	})
})

test(`a control opens onto the sky under a mouse, and shuts after`, async ({
	page,
}) => {
	await page.goto(STORY)
	for (const control of [
		`toggle-switch`,
		`range-slider`,
		`check-box`,
		`radio-button`,
	]) {
		const pane = page.locator(`${control} canvas`)
		await expect(pane).toHaveCount(0)
		await page.locator(`${control} > label`).first().hover()
		await expect(pane).toHaveCount(1)
		await page.mouse.move(1, 1)
		await expect(pane).toHaveCount(0)
	}
})
