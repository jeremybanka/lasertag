import { randomBytes } from "node:crypto"
import { createServer } from "node:http"
import { connect } from "node:net"

import { Silo } from "atom.io"
import { expect, test } from "vite-plus/test"

import { startLspDevtools } from "../../src/lsp/devtools.ts"

const silo = new Silo({
	name: `devtools-smoke`,
	lifespan: `ephemeral`,
	isProduction: true,
})
const token = randomBytes(32).toString(`hex`)
const enabled = { LASERTAG_LSP_DEVTOOLS: `1`, ATOM_IO_DEVTOOLS_TOKEN: token }

// Raw upgrade avoids adding a direct ws test dependency. Read headers only.
function upgrade(port: number, bearer?: string): Promise<string> {
	return new Promise((resolve, reject) => {
		const socket = connect(port, `127.0.0.1`, () => {
			socket.write(
				[
					`GET /atom-io-devtools HTTP/1.1`,
					`Host: 127.0.0.1:${port}`,
					`Connection: Upgrade`,
					`Upgrade: websocket`,
					`Sec-WebSocket-Version: 13`,
					`Sec-WebSocket-Key: ${randomBytes(16).toString(`base64`)}`,
					`Sec-WebSocket-Protocol: atom-io-devtools-v1`,
					...(bearer ? [`Authorization: Bearer ${bearer}`] : []),
					``,
					``,
				].join(`\r\n`),
			)
		})
		let data = ``
		socket.setTimeout(2000, () =>
			socket.destroy(new Error(`upgrade timed out`)),
		)
		socket.on(`error`, reject)
		socket.on(`close`, () => reject(new Error(`closed before headers`)))
		socket.on(`data`, (chunk) => {
			data += chunk.toString()
			if (data.includes(`\r\n\r\n`)) {
				resolve(data.split(`\r\n`)[0]!)
				socket.destroy()
			}
		})
	})
}

test(`disabled and invalid configuration do not announce a listener`, async () => {
	const messages: string[] = []
	await startLspDevtools(silo, { ATOM_IO_DEVTOOLS_TOKEN: token }, (m) =>
		messages.push(m),
	)()
	expect(messages).toEqual([])
	await startLspDevtools(silo, { LASERTAG_LSP_DEVTOOLS: `1` }, (m) =>
		messages.push(m),
	)()
	expect(messages).toEqual([expect.stringContaining(`disabled`)])
})

test(`authenticated loopback upgrade and idempotent shutdown`, async () => {
	let announce!: (message: string) => void
	const ready = new Promise<string>((resolve) => {
		announce = resolve
	})
	const stop = startLspDevtools(silo, enabled, announce)
	try {
		const message = await ready
		expect(message).not.toContain(token)
		const match = /http:\/\/127\.0\.0\.1:(\d+)$/.exec(message)
		expect(match).not.toBeNull()
		const port = Number(match![1])
		expect(await upgrade(port)).toContain(`403`)
		expect(await upgrade(port, randomBytes(32).toString(`hex`))).toContain(
			`403`,
		)
		expect(await upgrade(port, token)).toContain(`101`)
		await Promise.all([stop(), stop()])
		await expect(upgrade(port, token)).rejects.toThrow()
	} finally {
		await stop()
	}
}, 5000)

test(`immediate shutdown cancels pending import`, async () => {
	const messages: string[] = []
	const stop = startLspDevtools(silo, enabled, (m) => messages.push(m))
	await stop()
	await new Promise((resolve) => setTimeout(resolve, 50))
	expect(messages).toEqual([])
})

test(`occupied port fails without leaking the token`, async () => {
	const blocker = createServer()
	await new Promise<void>((resolve) => blocker.listen(0, `127.0.0.1`, resolve))
	const address = blocker.address()
	if (!address || typeof address === `string`) throw new Error(`missing port`)
	let announce!: (message: string) => void
	const ready = new Promise<string>((resolve) => {
		announce = resolve
	})
	const stop = startLspDevtools(
		silo,
		{ ...enabled, LASERTAG_LSP_DEVTOOLS_PORT: String(address.port) },
		announce,
	)
	try {
		const message = await ready
		expect(message).toContain(`disabled`)
		expect(message).not.toContain(token)
	} finally {
		await stop()
		await new Promise<void>((resolve) => blocker.close(() => resolve()))
	}
}, 5000)
