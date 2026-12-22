import { expect, test } from "@playwright/test"

/** The screens cut open to the sky, and the desk, which opens when very wide. */
const SCREENS = [
	`skylights--column-of-sky`,
	`skylights--horizon-slot`,
	`skylights--leaning-blade`,
	`skylights--mail`,
	`skylights--reader`,
	`skylights--sigils-for-people`,
	`skylights--sigils-for-documents`,
	`skylights--sigil-on-a-lock-screen`,
	`skylights--type-on-glass`,
	`skylights--crosses-on-glass`,
	`desktop--desk`,
]

/**
 * An opening touches no edge of the window, one, or two that are opposite.
 * Touching two that meet would take the corner between them.
 */
for (const [width, height] of [
	[390, 800],
	[1000, 900],
	[2400, 1200],
] as const) {
	test(`no skylight takes a corner of a ${width} pixel window`, async ({
		page,
	}) => {
		test.slow()
		await page.setViewportSize({ width, height })
		const corners: string[] = []
		for (const id of SCREENS) {
			await page.goto(`/iframe.html?id=${id}&viewMode=story`)
			await page
				.locator(`sky-window, light-opening`)
				.first()
				.waitFor({ state: `attached` })
			const taken = await page.evaluate(
				() =>
					[...document.querySelectorAll(`sky-window, light-opening`)].filter(
						(opening) => {
							const box = opening.getBoundingClientRect()
							if (box.width < 2 || box.height < 2) return false
							const across = box.left <= 1 || box.right >= window.innerWidth - 1
							const down = box.top <= 1 || box.bottom >= window.innerHeight - 1
							return across && down
						},
					).length,
			)
			if (taken > 0) corners.push(id)
		}
		expect(corners).toEqual([])
	})
}
