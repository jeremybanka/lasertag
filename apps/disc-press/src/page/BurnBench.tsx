import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { ProgressBar } from "overlake"
import { FormButton } from "overlake/desk"

import type { Fault } from "../model/checks.ts"
import type { Disc } from "../model/disc.ts"
import { clock, counted } from "../model/disc.ts"
import { mediaSaid, sizeSaid, whyNot } from "../model/media.ts"
import type { Burn, Drive, Pressing, PressState } from "../model/protocol.ts"
import { BURNING } from "../model/protocol.ts"
import { trackSeconds } from "../model/checks.ts"
import {
	burnIn,
	cancelBurn,
	download,
	holdPressing,
	pressingSelector,
	whyNotHere,
} from "./burn-state.ts"
import css from "./BurnBench.module.css"
import { discSelector, faultsSelector } from "./disc-state.ts"
import type { Line } from "./LineList.tsx"
import { LineList } from "./LineList.tsx"
import { pickFolder, pickImages } from "./image-deeds.ts"
import { forgetPressing, pressAtom, uploadsAtom } from "./link.ts"
import { sending } from "./sending.ts"
import { FaultList } from "./FaultList.tsx"
import { drawingAtom, pressDisc } from "./press-disc.ts"

const when = (time: number): string =>
	new Date(time).toLocaleString(undefined, {
		day: `numeric`,
		month: `short`,
		hour: `numeric`,
		minute: `2-digit`,
	})

/** What a burn is doing, in words. */
const doing = ({ progress, state }: Burn): string =>
	progress > 0 && progress < 1
		? `${state}, ${Math.floor(progress * 100)}%`
		: state

/**
 * What there is to know of every drive, for anyone on the network who looks:
 * what is in it, what it is burning, and how far it has got. The images it
 * can burn are beside it. The disc in hand can be made into one, and so can a
 * folder of files.
 */
export function BurnBench(): SpaElement {
	const getPress = useGetter(pressAtom) as () => PressState | undefined
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getFaults = useGetter(faultsSelector) as () => Fault[]
	const getPressing = useGetter(pressingSelector) as () => Pressing | undefined
	const getDrawing = useGetter(drawingAtom)
	const getUploads = useGetter(uploadsAtom)

	const missing = (): string[] => getPress()?.missing ?? []
	/** Why the disc cannot be pressed now, if it cannot. */
	const stopped = (): string | undefined => {
		if (getPress() === undefined) return `the server has not answered`
		if (missing().length > 0) return `the server needs ${missing().join(`, `)}`
		const wrong = getFaults().filter(({ kind }) => kind === `danger`).length
		return wrong === 0 ? undefined : `fix ${wrong} first`
	}
	const burnOf = (drive: Drive): Burn | undefined => {
		const burns = (getPress()?.burns ?? []).filter(
			(each) => each.drive === drive.id,
		)
		return (
			burns.find(({ state }) => BURNING.includes(state)) ??
			burns.toSorted((a, b) => b.changed - a.changed)[0]
		)
	}
	const isGoing = (burn: Burn | undefined): burn is Burn =>
		burn !== undefined && BURNING.includes(burn.state)
	/** Why the image in hand will not go in a drive now, if it will not. */
	const refusal = (drive: Drive): string | undefined => {
		const pressing = getPressing()
		if (pressing === undefined) return `there is no image to burn`
		if (pressing.state !== `ready`) return `the image is not ready`
		return whyNotHere(drive, getPress()!)
	}
	const images = (): Line[] => [
		...sending(getUploads(), `image`),
		...(getPress()?.pressings ?? [])
			.toSorted((a, b) => b.made - a.made)
			.map((pressing) => ({
				id: pressing.id,
				words: pressing.name,
				under:
					pressing.state === `failed`
						? (pressing.error ?? `it could not be pressed`)
						: pressing.state === `pressing`
							? `${pressing.step}, ${Math.floor(pressing.progress * 100)}%`
							: when(pressing.made),
				tail: pressing.state === `ready` ? sizeSaid(pressing.bytes) : undefined,
				tone: pressing.state === `failed` ? (`danger` as const) : undefined,
				share: pressing.state === `pressing` ? pressing.progress : undefined,
				current: pressing.id === getPressing()?.id,
				onPress: () => holdPressing(pressing.id),
			})),
	]
	const burnt = (): Line[] =>
		(getPress()?.burns ?? [])
			.filter(({ state }) => !BURNING.includes(state))
			.toSorted((a, b) => b.changed - a.changed)
			.slice(0, 12)
			.map((burn) => ({
				id: burn.id,
				words: burn.name,
				under: burn.error ?? when(burn.changed),
				tail: burn.state,
				tone: burn.state === `failed` ? (`danger` as const) : undefined,
			}))
	const room = (): string => {
		const { free = 0, total = 0 } = getPress()?.room ?? {}
		return total === 0 ? `` : `${sizeSaid(free)} free on the server`
	}

	return (
		<burn-bench class={css.class}>
			<burn-floor>
				<section aria-label="Drives">
					<h3>drives</h3>
					{getPress()?.drivesError === undefined ? null : (
						<p data-tone="danger">{getPress()!.drivesError}</p>
					)}
					{getPress() !== undefined &&
					getPress()!.drivesError === undefined &&
					getPress()!.drives.length === 0 ? (
						<p>there is no drive that burns discs</p>
					) : null}
					{(getPress()?.drives ?? []).map((drive) => (
						<burn-drive key={drive.id} data-drive={drive.id}>
							<drive-said>
								<b>{drive.name}</b>
								<small>
									{[drive.model, drive.host].filter(Boolean).join(`, `)}
								</small>
							</drive-said>
							<drive-media>{mediaSaid(drive)}</drive-media>
							<ProgressBar
								label={
									isGoing(burnOf(drive))
										? doing(burnOf(drive)!)
										: `nothing to burn`
								}
								value={isGoing(burnOf(drive)) ? burnOf(drive)!.progress : 0}
								max={1}
							/>
							<drive-foot>
								<span>
									{isGoing(burnOf(drive))
										? `${burnOf(drive)!.name}: ${doing(burnOf(drive)!)}`
										: (refusal(drive) ??
											whyNot(drive.media, getPressing()!.bytes) ??
											`ready to burn`)}
								</span>
								{isGoing(burnOf(drive)) &&
								[`needs a disc`, `waiting`].includes(burnOf(drive)!.state) ? (
									<FormButton onClick={() => cancelBurn(burnOf(drive)!.id)}>
										call off
									</FormButton>
								) : (
									<FormButton
										variant="accent"
										disabled={refusal(drive) !== undefined}
										onClick={() => burnIn(drive.id)}
									>
										burn
									</FormButton>
								)}
							</drive-foot>
						</burn-drive>
					))}
				</section>
				<section aria-label="Images">
					<h3>images</h3>
					<LineList
						label="Images"
						lines={images()}
						empty="none yet: press the disc, or add one"
					/>
					{getPressing() === undefined ? null : (
						<bench-buttons>
							<FormButton
								disabled={getPressing()!.state !== `ready`}
								onClick={() => download(getPressing()!)}
							>
								download
							</FormButton>
							<FormButton onClick={() => forgetPressing(getPressing()!)}>
								remove
							</FormButton>
						</bench-buttons>
					)}
					<bench-buttons>
						<FormButton hint="i" onClick={pickImages}>
							add image
						</FormButton>
						<FormButton hint="f" onClick={pickFolder}>
							add folder
						</FormButton>
					</bench-buttons>
					<p>{room()}</p>
					{burnt().length === 0 ? null : <h4>burnt</h4>}
					<LineList label="Burnt" lines={burnt()} />
				</section>
				<section aria-label="This disc">
					<h3>this disc</h3>
					<p>
						{getDisc() === undefined
							? ``
							: `${counted(getDisc()!.menus.length, `menu`)}, ${counted(getDisc()!.tracks.length, `track`)}, ${clock(trackSeconds(getDisc()!))}`}
					</p>
					<FaultList />
					<bench-buttons>
						<FormButton
							variant="accent"
							hint="y"
							disabled={stopped() !== undefined || getDrawing() !== undefined}
							onClick={pressDisc}
						>
							press
						</FormButton>
						<span>
							{getDrawing() === undefined
								? (stopped() ?? `makes an image to burn`)
								: `drawing the menus, ${Math.floor(getDrawing()! * 100)}%`}
						</span>
					</bench-buttons>
				</section>
			</burn-floor>
		</burn-bench>
	)
}
