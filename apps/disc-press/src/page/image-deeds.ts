/** Bringing an image, or a folder to make one of, that was not pressed here. */
import { setState } from "atom.io"

import type { Listed } from "../model/folder.ts"
import { folderFault } from "../model/folder.ts"
import { holdPressing } from "./burn-state.ts"
import { pickFiles, send, troubleAtom, upload } from "./link.ts"

/** A file of a folder, and its path from inside it. */
type Inside = { path: string; file: File }

const isImage = ({ name }: File): boolean => /\.(iso|img)$/i.test(name)
const inHand = { then: ({ id }: { id: string }): void => holdPressing(id) }

function sendImages(files: Iterable<File>): void {
	for (const file of files)
		upload({ kind: `image`, name: file.name }, `/api/images`, file, inHand)
}

/**
 * A folder goes as one body: what its files are, and then all of them, end to
 * end. A blob of files is not read until it is sent, however large they are.
 */
function sendFolder(name: string, inside: readonly Inside[]): void {
	const files = inside.map(({ file, path }): Listed => ({
		path,
		bytes: file.size,
		changed: file.lastModified,
	}))
	// The server would say so too, but not until it had begun to arrive.
	const fault = folderFault(files)
	setState(troubleAtom, fault)
	if (fault !== undefined) return
	const listing = new Blob([JSON.stringify(files)])
	upload(
		{ kind: `image`, name },
		`/api/folders`,
		new Blob([listing, ...inside.map(({ file }) => file)]),
		{ headers: { "x-listing": `${listing.size}` }, ...inHand },
	)
}

export function pickImages(): void {
	pickFiles(`.iso,.img`, sendImages)
}

export function pickFolder(): void {
	const field = document.createElement(`input`)
	field.type = `file`
	field.webkitdirectory = true
	field.addEventListener(`change`, () => {
		const files = [...(field.files ?? [])]
		const [name = ``] = (files[0]?.webkitRelativePath ?? ``).split(`/`)
		sendFolder(
			name,
			files.map((file) => ({
				file,
				path: file.webkitRelativePath.slice(name.length + 1),
			})),
		)
	})
	field.click()
}

async function insideOf(
	folder: FileSystemDirectoryEntry,
	before = ``,
): Promise<Inside[]> {
	const reader = folder.createReader()
	const inside: Inside[] = []
	for (;;) {
		// It gives a hundred or so at a time, and then none.
		const entries = await new Promise<FileSystemEntry[]>((resolve, reject) => {
			reader.readEntries(resolve, reject)
		})
		if (entries.length === 0) return inside
		for (const entry of entries) {
			const path = before + entry.name
			if (entry.isDirectory)
				inside.push(
					...(await insideOf(entry as FileSystemDirectoryEntry, `${path}/`)),
				)
			else
				inside.push({
					path,
					file: await new Promise<File>((resolve, reject) => {
						;(entry as FileSystemFileEntry).file(resolve, reject)
					}),
				})
		}
	}
}

/**
 * Take what is dropped on the page: images and folders are to be burned, and
 * any other file is footage. Gives back which of the two there was.
 */
export function takeDrop(data: DataTransfer): `footage` | `image` | undefined {
	// All of this is gone once the drop is over, so it is asked for at once.
	const folders = [...data.items]
		.map((item) => item.webkitGetAsEntry())
		.filter((entry) => entry?.isDirectory === true)
	const names = new Set(folders.map((entry) => entry!.name))
	// A folder is among the files too, as one that cannot be read.
	const files = [...data.files].filter(({ name }) => !names.has(name))
	const footage = files.filter((file) => !isImage(file))
	sendImages(files.filter(isImage))
	send(footage)
	for (const folder of folders)
		insideOf(folder as FileSystemDirectoryEntry).then(
			(inside) => sendFolder(folder!.name, inside),
			() => setState(troubleAtom, `${folder!.name} could not be read`),
		)
	if (footage.length > 0) return `footage`
	return files.length + folders.length > 0 ? `image` : undefined
}
