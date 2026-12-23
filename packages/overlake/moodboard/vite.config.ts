import { readFile, writeFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

import spa from "@atom.io/spa/vite"
import type { Plugin } from "vite"
import { defineConfig } from "vite"

const root = fileURLToPath(new URL(`.`, import.meta.url))

/** The rounds still open to judge. A finished round's answers are read-only. */
const OPEN: number[] = [11]

/** Keeps a round's answers in `verdicts.json`, beside the cards they are about. */
const verdicts: Plugin = {
	name: `moodboard-verdicts`,
	configureServer(server) {
		server.middlewares.use(`/verdicts`, (request, response) => {
			const round =
				request.url === "/light" ? "light" : Number(request.url?.slice(1))
			if (round !== "light" && !OPEN.includes(round)) {
				response.statusCode = 404
				response.end(`{}`)
				return
			}
			const file =
				round === "light"
					? `${root}light/verdicts.json`
					: `${root}rounds/${round}/verdicts.json`
			response.setHeader(`content-type`, `application/json`)
			if (request.method !== `POST`) {
				void readFile(file, `utf8`).then(
					(text) => response.end(text),
					() => response.end(`{}`),
				)
				return
			}
			let body = ``
			request.on(`data`, (chunk) => {
				body += String(chunk)
				if (body.length > 1_000_000) request.destroy()
			})
			request.on(`end`, () => {
				try {
					JSON.parse(body)
				} catch {
					response.statusCode = 400
					response.end(`{}`)
					return
				}
				void writeFile(file, body).then(
					() => response.end(`{}`),
					() => {
						response.statusCode = 500
						response.end(`{}`)
					},
				)
			})
		})
	},
}

/**
 * Sinko is all rights reserved and this repository is public, so a page that
 * is kept here never carries it, even where round four's ignored font files
 * have been built. Its cards fall back to the next typeface.
 */
const SINKO_FACE = /@font-face\s*\{[^}]*font-family:\s*["']?Sinko[^}]*\}/g

/** Builds to one HTML file that opens on its own, with nothing beside it. */
export const oneFile: Plugin = {
	name: `moodboard-one-file`,
	enforce: `post`,
	generateBundle(_, bundle) {
		const page = bundle[`index.html`]
		if (page?.type !== `asset`) return
		let html = String(page.source)
		for (const [name, part] of Object.entries(bundle)) {
			if (part.type === `chunk`) {
				// A page kept whole inside the script must not end or comment it.
				const code = part.code
					.replaceAll(`</script`, `<\\/script`)
					.replaceAll(`<!--`, `<\\!--`)
				html = html.replace(
					/<script type="module"[^>]*><\/script>/,
					() => `<script type="module">${code}</script>`,
				)
				delete bundle[name]
			} else if (name.endsWith(`.css`)) {
				html = html.replace(
					/<link rel="stylesheet"[^>]*>/,
					() =>
						`<style>${String(part.source).replaceAll(SINKO_FACE, ``)}</style>`,
				)
				delete bundle[name]
			}
		}
		if (/data:font\/ttf/.test(html))
			throw new Error(`The page still carries a font that must stay local.`)
		page.source = html
	},
}

export default defineConfig({
	root,
	base: `./`,
	plugins: [
		// Round eleven shows the library's own pages.
		spa({
			include:
				/\/packages\/overlake\/(src|stories|templates|moodboard)\/.*\.tsx$/,
		}),
		verdicts,
		oneFile,
	],
	build: {
		assetsInlineLimit: 10_000_000,
		cssCodeSplit: false,
		modulePreload: false,
		outDir: `${root}dist`,
		target: `es2024`,
	},
	server: {
		host: true,
		port: 6010,
		strictPort: true,
		// The answers file changing is not a reason to reload the page.
		watch: { ignored: [`**/verdicts.json`, `**/dist/**`] },
	},
})
