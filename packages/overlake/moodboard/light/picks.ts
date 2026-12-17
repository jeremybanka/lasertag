import type { SkyPaletteName } from "../../src/sky.ts"

export const surfaces = {
	paper: "paper",
	tile: "solid tile",
	open: "open sky",
	quiet: "quiet glass",
	window: "tile glass",
}
export type Surface = keyof typeof surfaces
export type Slot = `${Surface}/${SkyPaletteName}`
export type Treatment = {
	blend: string
	mono: boolean
	grain: number
	scale: number
	tint: string
	veil: number
	ink: string
	strength: number
	detail: number
	note: string
}
export type Picked = {
	treatment: Treatment
	seconds: number
	width: number
	height: number
	minimum: number
	belowPercent: number
}
type Book = { savedAt: number; winners: Partial<Record<Slot, Picked>> }
const key = "overlake-light-winners-1"
const url = "/verdicts/light"
const served = location.protocol.startsWith("http")
export function picks(status: HTMLElement) {
	let book: Book = { savedAt: 0, winners: {} }
	try {
		const cached = localStorage.getItem(key)
		if (cached) book = JSON.parse(cached) as Book
	} catch {
		/* The export also works without browser storage. */
	}
	let queue = Promise.resolve()
	return {
		async load() {
			if (!served) return
			try {
				const res = await fetch(url)
				if (!res.ok) return
				const remote = (await res.json()) as Book
				if (remote.savedAt > book.savedAt && remote.winners) book = remote
			} catch {
				/* A portable proof can also be served without the survey server. */
			}
		},
		get(slot: Slot) {
			return book.winners[slot]
		},
		set(slot: Slot, value: Picked | undefined) {
			if (value) book.winners[slot] = structuredClone(value)
			else delete book.winners[slot]
			book.savedAt = Date.now()
			const body = JSON.stringify(book, null, "\t")
			let local = "download to keep your picks"
			try {
				localStorage.setItem(key, body)
				local = "saved in this browser"
			} catch {
				/* Show the export reminder. */
			}
			status.textContent = local
			if (served)
				queue = queue.then(async () => {
					try {
						const response = await fetch(url, {
							method: "POST",
							headers: { "content-type": "application/json" },
							body,
						})
						status.textContent = response.ok ? "saved to the study" : local
					} catch {
						status.textContent = local
					}
				})
		},
		download() {
			const a = document.createElement("a")
			a.href = URL.createObjectURL(
				new Blob([JSON.stringify(book, null, "\t")], {
					type: "application/json",
				}),
			)
			a.download = "overlake-winners.json"
			a.click()
			setTimeout(() => URL.revokeObjectURL(a.href), 1000)
		},
		count() {
			return Object.keys(book.winners).length
		},
	}
}
