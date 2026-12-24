/** The line to the server: what it says, and what is asked of it. */
import { atom, getState, setState } from "atom.io"

import { newId } from "../model/disc.ts"
import type { Burn, Footage, Pressing, PressState } from "../model/protocol.ts"

/** What the server last said. Nothing, until it has said something. */
export const pressAtom = atom<PressState | undefined>({
	key: `press`,
	default: undefined,
})
/** Whether the server can be heard. */
export const heardAtom = atom<boolean>({ key: `heard`, default: true })

/** Files on their way to the server. */
export type Upload = {
	id: string
	/** What it will be when it is there. */
	kind: `footage` | `image`
	name: string
	/** From 0 to 1. */
	sent: number
	error?: string
}
export const uploadsAtom = atom<Upload[]>({ key: `uploads`, default: [] })

/** What has gone wrong that no one place on the page has to do with. */
export const troubleAtom = atom<string | undefined>({
	key: `trouble`,
	default: undefined,
})

export class Refused extends Error {
	readonly status: number
	constructor(status: number, why: string) {
		super(why)
		this.status = status
	}
}

export async function ask<T>(
	path: string,
	method = `GET`,
	body?: unknown,
): Promise<T> {
	const answer = await fetch(path, {
		method,
		...(body === undefined
			? {}
			: { body: body instanceof Blob ? body : JSON.stringify(body) }),
	}).catch(() => {
		throw new Refused(0, `the server cannot be reached`)
	})
	const said = (await answer.json().catch(() => ({}))) as T & { error?: string }
	if (!answer.ok)
		throw new Refused(answer.status, said.error ?? `the server said no`)
	return said
}

/** Do something that may go wrong, and say so if it does. */
export function attempt(work: Promise<unknown>): void {
	setState(troubleAtom, undefined)
	work.catch((error: unknown) => {
		setState(troubleAtom, error instanceof Error ? error.message : `${error}`)
	})
}

/** Listen to the server for as long as the page is open. */
export function listen(): () => void {
	const events = new EventSource(`/api/events`)
	events.addEventListener(`message`, ({ data }) => {
		setState(pressAtom, JSON.parse(data as string) as PressState)
		setState(heardAtom, true)
	})
	// It goes on trying by itself, and says so when it is heard again.
	events.addEventListener(`error`, () => {
		setState(heardAtom, false)
	})
	return () => {
		events.close()
	}
}

export function footageOf(id: string | undefined): Footage | undefined {
	return getState(pressAtom)?.footage.find((each) => each.id === id)
}

export type FrameHeight = 96 | 240 | 720

export function frameUrl(
	footage: string,
	at: number,
	height: FrameHeight,
): string {
	return `/api/footage/${footage}/frame?at=${at.toFixed(2)}&high=${height}`
}

export function previewUrl(footage: string): string {
	return `/api/footage/${footage}/preview`
}

/**
 * Send something large. `fetch` cannot say how much it has sent, which for a
 * film is the one thing to know, so this is the older way.
 */
export function upload(
	what: Pick<Upload, `kind` | `name`>,
	path: string,
	body: Blob,
	options: {
		headers?: Readonly<Record<string, string>>
		/** Is given what the server made of it. */
		then?: (made: { id: string }) => void
	} = {},
): void {
	const id = newId()
	const change = (part: Partial<Upload>): void => {
		setState(uploadsAtom, (uploads) =>
			uploads.map((each) => (each.id === id ? { ...each, ...part } : each)),
		)
	}
	setState(uploadsAtom, (uploads) => [...uploads, { ...what, id, sent: 0 }])
	const request = new XMLHttpRequest()
	request.open(`POST`, path)
	request.setRequestHeader(`x-name`, encodeURIComponent(what.name))
	for (const [name, value] of Object.entries(options.headers ?? {}))
		request.setRequestHeader(name, value)
	request.upload.addEventListener(`progress`, ({ loaded, total }) => {
		change({ sent: total === 0 ? 0 : loaded / total })
	})
	request.addEventListener(`load`, () => {
		if (request.status === 200) {
			forgetUpload(id)
			options.then?.(JSON.parse(request.responseText) as { id: string })
		} else change({ error: errorIn(request.responseText) })
	})
	request.addEventListener(`error`, () => {
		change({ error: `it did not arrive` })
	})
	request.send(body)
}

/** Send files of video. */
export function send(files: Iterable<File>): void {
	for (const file of files)
		upload({ kind: `footage`, name: file.name }, `/api/footage`, file)
}

function errorIn(text: string): string {
	try {
		return (JSON.parse(text) as { error?: string }).error ?? `it was refused`
	} catch {
		return `it was refused`
	}
}

export function forgetUpload(id: string): void {
	setState(uploadsAtom, (uploads) => uploads.filter((each) => each.id !== id))
}

/** Ask for files, as a button does that is not a file field. */
export function pickFiles(accept: string, then: (files: File[]) => void): void {
	const field = document.createElement(`input`)
	field.type = `file`
	field.accept = accept
	field.multiple = true
	field.addEventListener(`change`, () => {
		then([...(field.files ?? [])])
	})
	field.click()
}

export function pickFootage(): void {
	pickFiles(`video/*,.mkv,.mpg,.vob,.ts,.m2ts`, send)
}

export function burn(pressing: string, drive: string): void {
	attempt(ask<Burn>(`/api/burns`, `POST`, { pressing, drive }))
}

export function forgetPressing({ id }: Pressing): void {
	attempt(ask(`/api/pressings/${id}`, `DELETE`))
}
