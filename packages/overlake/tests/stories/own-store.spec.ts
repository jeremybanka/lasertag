import type { Page } from "@playwright/test"
import { expect, test } from "@playwright/test"

// An application may keep its state in a store of its own (`Silo`). Every
// component then reads and writes that one, and never atom.io's.

/** The states of overlake that atom.io's own store has any member of. */
function strays(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const { ATOM_IO_IMPLICIT_STORE: store } = globalThis as unknown as {
			ATOM_IO_IMPLICIT_STORE?: {
				atoms: ReadonlyMap<string, { family?: { key: string } }>
			}
		}
		return [...(store?.atoms.values() ?? [])].flatMap(({ family }) =>
			family === undefined ? [] : [family.key],
		)
	})
}
async function open(page: Page, story: string): Promise<string[]> {
	const errors: string[] = []
	page.on(`pageerror`, (error) => errors.push(String(error)))
	page.on(`console`, (message) => {
		// atom.io's own complaints, and not the browser's of a missing icon.
		if (message.text().startsWith(`❌`)) errors.push(message.text())
	})
	await page.goto(
		`/iframe.html?id=own-store--${story}&viewMode=story&globals=skyShows:off;grain:off`,
	)
	return errors
}

test(`a desk works in an application's own store`, async ({ page }) => {
	const errors = await open(page, `desk`)
	const rows = page.locator(`desk-row`)
	await expect(rows).toHaveCount(3)
	await page.keyboard.press(`s`)
	await page.keyboard.press(`x`)
	await expect(rows).toHaveText([`platform one`, `platform three`])
	await page.keyboard.press(`z`)
	await expect(rows).toHaveCount(3)

	// The palette, which finds a command, does it and is put away.
	await page.keyboard.press(`p`)
	const palette = page.locator(`command-palette`)
	await palette.locator(`input`).fill(`zoom`)
	await page.keyboard.press(`Enter`)
	await expect(page.locator(`desk-world`)).toHaveAttribute(`data-zoom`, `out`)
	await expect(palette).toHaveCount(0)

	expect(await strays(page)).toEqual([])
	expect(errors).toEqual([])
})

test(`and so does every control that keeps something to itself`, async ({
	page,
}) => {
	const errors = await open(page, `controls`)
	await page.locator(`text-box input`).fill(`Harbour`)
	await expect(page.locator(`text-box`)).toContainText(`7`)
	await page.getByText(`a train`).click()
	await expect(page.getByRole(`menuitem`, { name: `open` })).toBeVisible()
	await page.keyboard.press(`Escape`)
	await page.locator(`desk-fold > button`).click()
	await expect(page.getByText(`more of it`)).toBeVisible()
	expect(await strays(page)).toEqual([])
	expect(errors).toEqual([])
})
