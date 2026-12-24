/** The server with stand-ins, and two pieces of footage: serve.ts <port> */
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

import { burnerHere } from "../src/server/burner-here.ts"
import { openStore } from "../src/server/store.ts"
import { pressServer } from "../src/server/press-server.ts"
import { standIns } from "./stand-ins.ts"
import { footage } from "./unit/sample.ts"

const port = Number(process.argv[2] ?? 4610)
const data = await mkdtemp(path.join(tmpdir(), `disc-press-specs-`))
const drive = path.join(data, `practice.img`)
await writeFile(drive, ``)
const store = await openStore(data)
for (const id of [`foot1`, `foot2`]) {
	await mkdir(store.at(`footage`, id, `frames`), { recursive: true })
	await writeFile(store.at(`footage`, id, `source`), `video`)
	await writeFile(store.at(`footage`, id, `preview.mp4`), `video`)
	await store.writeJson(footage(id), `footage`, id, `about.json`)
}
const { run } = standIns()
const { close, server } = await pressServer({
	data,
	page: path.resolve(import.meta.dirname, `../dist/page`),
	run,
	missing: [],
	burner: ({ changed, store: kept }) =>
		burnerHere({ store: kept, run, changed, devices: [`stdio:${drive}`] }),
})
server.listen(port, () => console.log(`the stand-in press is at ${port}`))
for (const signal of [`SIGINT`, `SIGTERM`] as const)
	process.once(signal, () => {
		close()
		void rm(data, { recursive: true, force: true }).then(() => process.exit(0))
	})
