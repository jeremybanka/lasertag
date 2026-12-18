import { expect, test } from "@playwright/test"

/**
 * Noise from a filter is worked out again on every frame where nothing but
 * the processor paints, as here. So the grain is drawn once, and every grain
 * on the page is a copy of that picture.
 */
test(`the grain is drawn once, and the page is told where the picture is`, async ({
	page,
}) => {
	await page.goto(`/iframe.html?id=controls--button-set&viewMode=story`)
	for (const half of [`light`, `dark`]) {
		await expect
			.poll(() =>
				page.evaluate(
					(name) => document.documentElement.style.getPropertyValue(name),
					`--grain-${half}`,
				),
			)
			.toContain(`blob:`)
	}
	// The picture is one that loads: a grain that shows it has a size.
	const loaded = await page.evaluate(async () => {
		const value =
			document.documentElement.style.getPropertyValue(`--grain-light`)
		const image = new Image()
		image.src = value.slice(5, -2)
		await image.decode()
		return image.naturalWidth
	})
	expect(loaded).toBe(1024)
})
