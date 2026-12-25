import { mkdir, writeFile } from "node:fs/promises"
import { buffer } from "node:stream/consumers"
import { fileURLToPath } from "node:url"

import spa from "@atom.io/spa/vite"
import type { Plugin } from "vite"
import { defineConfig } from "vite"

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url))

/** Keeps what `stills.html` renders, in `src/stills`, while it is served. */
const keepStills: Plugin = {
	name: "overlake-stills",
	configureServer(server) {
		server.middlewares.use("/save/", (request, response) => {
			const name = /^\/([a-z-]+\.webp)$/.exec(request.url ?? "")?.[1]
			if (request.method !== "POST" || !name) {
				response.writeHead(400).end()
				return
			}
			void (async () => {
				await mkdir(local("../src/stills"), { recursive: true })
				await writeFile(local(`../src/stills/${name}`), await buffer(request))
				response.writeHead(204).end()
			})()
		})
	},
}

export default defineConfig({
	plugins: [spa({ include: /\/(src|stories)\/.*\.tsx$/ }), keepStills],
	// Saving a picture is not a change to the page that made it.
	server: { watch: { ignored: ["**/src/stills/**"] } },
	build: {
		rollupOptions: { input: [local("index.html"), local("designs.html")] },
	},
})
