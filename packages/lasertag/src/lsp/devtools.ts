import { createServer } from "node:http"
import type { Socket } from "node:net"

import type { Silo } from "atom.io"

/** Explicitly authorized local control; never enabled by workspace settings. */
export function startLspDevtools(
	silo: Silo,
	env: NodeJS.ProcessEnv = process.env,
	report: (message: string) => void = (message) => {
		process.stderr.write(`[lasertag-lsp] ${message}\n`)
	},
): () => Promise<void> {
	if (env.LASERTAG_LSP_DEVTOOLS !== `1`) return async () => {}
	const token = env.ATOM_IO_DEVTOOLS_TOKEN
	const rawPort = env.LASERTAG_LSP_DEVTOOLS_PORT ?? `0`
	const port = Number(rawPort)
	if (
		!token ||
		!/^[a-fA-F0-9]{64}$/.test(token) ||
		!/^\d{1,5}$/.test(rawPort) ||
		port > 65535
	) {
		report(`Devtools disabled: expected a 64-digit hex token and valid port`)
		return async () => {}
	}
	const server = createServer((_request, response) => {
		response.writeHead(404, { Connection: `close` }).end()
	})
	const sockets = new Set<Socket>()
	server.on(`connection`, (socket) => {
		sockets.add(socket)
		socket.once(`close`, () => sockets.delete(socket))
	})
	let stopped = false
	let detach: (() => void) | undefined
	let closing: Promise<void> | undefined
	const stop = (): Promise<void> => {
		if (closing) return closing
		stopped = true
		closing = new Promise<void>((resolve) => {
			try {
				detach?.()
			} catch {
				report(`Devtools detach failed`)
			} finally {
				server.close(() => resolve())
				for (const socket of sockets) socket.destroy()
			}
		})
		return closing
	}
	server.on(`error`, () => {
		report(`Devtools disabled: HTTP listener failed`)
		void stop()
	})
	void import(`@atom.io/devtools/standalone`)
		.then(({ attachDevtoolsWebSocket }) => {
			if (stopped) return
			detach = attachDevtoolsWebSocket(server, silo, {
				token,
				productionAccess: `control`,
			})
			server.listen(port, `127.0.0.1`, () => {
				if (stopped) return
				const address = server.address()
				if (address && typeof address !== `string`) {
					report(`Devtools CONTROL enabled at http://127.0.0.1:${address.port}`)
				}
			})
		})
		.catch(() => {
			if (stopped) return
			report(`Devtools disabled: attachment failed`)
			void stop()
		})
	return stop
}
