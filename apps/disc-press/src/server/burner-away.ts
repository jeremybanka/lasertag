/**
 * The drives of a celilo `burner`, which has a worker on each machine that has
 * a drive. It keeps the images and does the burning. This gives it a disc, and
 * says what it says.
 */
import { openAsBlob } from "node:fs"

import type { Burn, BurnState, Drive, Media } from "../model/protocol.ts"
import type { Burner } from "./burner.ts"
import { newId } from "../model/disc.ts"
import { reasonOf } from "./footage.ts"

const LOOK = 3000

type AwayState = {
	images: { id: string; digest: string }[]
	workers: {
		id: string
		name: string
		online: boolean
		drives: {
			id: string
			name: string
			model: string
			media: {
				state: Media[`state`]
				type?: string
				capacityBytes?: number
				volumeId?: string
			}
		}[]
	}[]
	jobs: {
		id: string
		imageName: string
		imageDigest: string
		workerId: string
		driveId: string
		status: string
		progress: number
		message: string
		error?: string
		createdAt: number
		updatedAt: number
	}[]
}

const STATES: Readonly<Record<string, BurnState>> = {
	queued: `waiting`,
	assigned: `waiting`,
	staging: `copying`,
	waiting_for_media: `needs a disc`,
	burning: `burning`,
	verifying: `checking`,
	complete: `done`,
	failed: `failed`,
}

/**
 * What the burner says, as this server says it.
 *
 * @internal
 */
export function readAway(
	state: AwayState,
	pressingOf: (digest: string) => string | undefined,
): { drives: Drive[]; burns: Burn[] } {
	return {
		drives: state.workers.flatMap((worker) =>
			worker.drives.map(({ id, media, model, name }) => ({
				id: `${worker.id}/${id}`,
				name,
				model,
				host: worker.name,
				online: worker.online,
				media: {
					state: media.state,
					type: media.type,
					bytes: media.capacityBytes,
					label: media.volumeId,
				},
			})),
		),
		burns: state.jobs.map((job) => {
			const now = STATES[job.status] ?? `waiting`
			const says = now === `failed` || now === `needs a disc`
			return {
				id: job.id,
				pressing: pressingOf(job.imageDigest),
				name: job.imageName.replace(/\.iso$/i, ``),
				drive: `${job.workerId}/${job.driveId}`,
				state: now,
				progress: now === `done` ? 1 : Math.min(1, job.progress / 100),
				made: job.createdAt,
				changed: job.updatedAt,
				error: says ? (job.error ?? job.message) : undefined,
			}
		}),
	}
}

export function burnerAway(config: {
	url: string
	password: string
	pressingOf: (digest: string) => string | undefined
	changed: () => void
}): Burner {
	const { changed, password, pressingOf } = config
	const authorization = `Basic ${Buffer.from(`burner:${password}`).toString(`base64`)}`
	let drives: Drive[] = []
	let burns: Burn[] = []
	/** Those on their way there, which it does not know of yet. */
	const sending = new Map<string, Burn>()
	let error: string | undefined
	let state: AwayState | undefined
	let closed = false
	let timer: ReturnType<typeof setTimeout> | undefined

	const ask = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
		const answer = await fetch(new URL(path, config.url), {
			...init,
			headers: { ...init.headers, authorization },
		})
		if (answer.ok) return (await answer.json()) as T
		const said = (await answer.json().catch(() => ({}))) as { error?: string }
		throw new Error(
			answer.status === 401
				? `the burner does not know the password`
				: (said.error ?? `the burner answered ${answer.status}`),
		)
	}
	const look = async (): Promise<void> => {
		const before = JSON.stringify([drives, burns, error])
		try {
			state = await ask<AwayState>(`/api/state`, {
				signal: AbortSignal.timeout(10_000),
			})
			;({ drives, burns } = readAway(state, pressingOf))
			error = undefined
		} catch (reason) {
			error = `the burner does not answer: ${reasonOf(reason)}`
			drives = drives.map((drive) => ({ ...drive, online: false }))
		}
		if (before !== JSON.stringify([drives, burns, error])) changed()
	}
	const round = async (): Promise<void> => {
		await look()
		if (!closed) timer = setTimeout(() => void round(), LOOK)
	}
	void round()

	return {
		drives: () => drives,
		burns: () =>
			[...sending.values(), ...burns].sort((a, b) => b.made - a.made),
		error: () => error,
		burn: async (image, drive) => {
			const [workerId, driveId] = drive.split(`/`)
			if (!drives.some(({ id }) => id === drive))
				throw new Error(`there is no such drive`)
			const now = Date.now()
			const burn: Burn = {
				id: newId(),
				pressing: image.pressing,
				name: image.name,
				drive,
				state: `copying`,
				progress: 0,
				made: now,
				changed: now,
			}
			sending.set(burn.id, burn)
			changed()
			const send = async (): Promise<void> => {
				const known = state?.images.find(
					({ digest }) => digest === image.digest,
				)
				const imageId =
					known?.id ??
					(
						await ask<{ id: string }>(`/api/images`, {
							method: `POST`,
							body: await openAsBlob(image.file),
							headers: {
								"content-type": `application/octet-stream`,
								"x-burner-filename": fileName(image.name),
							},
						})
					).id
				if (!sending.has(burn.id)) return
				await ask(`/api/jobs`, {
					method: `POST`,
					body: JSON.stringify({ imageId, workerId, driveId }),
					headers: { "content-type": `application/json` },
				})
				await look()
				sending.delete(burn.id)
			}
			void send()
				.catch((reason: unknown) => {
					sending.set(burn.id, {
						...burn,
						state: `failed`,
						error: reasonOf(reason),
						changed: Date.now(),
					})
				})
				.finally(changed)
			return burn
		},
		cancel: async (id) => {
			// The burner has no way to call off a job that it has been given.
			if (!sending.delete(id))
				throw new Error(`the burner has it now, and cannot be told to stop`)
			changed()
		},
		// Its drives go on whatever becomes of this server.
		writing: () => false,
		close: () => {
			closed = true
			clearTimeout(timer)
		},
	}
}

/** A name that goes in a header, and that the burner takes. */
export function fileName(name: string): string {
	const plain = name
		.normalize(`NFKD`)
		.replace(/[^\w .-]+/g, ``)
		.replace(/ +/g, ` `)
		.trim()
		.slice(0, 100)
	return `${plain === `` ? `disc` : plain}.iso`
}
