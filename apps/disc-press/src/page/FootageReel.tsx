import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import {
	FormButton,
	FormChoice,
	FormColumn,
	FormNumber,
	FormPair,
	FormPicker,
	FormRow,
} from "overlake/desk"

import type { Disc, Track } from "../model/disc.ts"
import { clock, MENU_HEIGHT, menuWidth, trackNamed } from "../model/disc.ts"
import type { Piece } from "./disc-state.ts"
import { discSelector, letGo, placeBackdrop, placePiece } from "./disc-state.ts"
import { ButtonRow } from "./ButtonRow.tsx"
import { FilmStrip } from "./FilmStrip.tsx"
import css from "./FootageReel.module.css"
import { graspRef } from "./grasp.ts"
import { frameUrl } from "./link.ts"
import {
	carriedAtom,
	chooseEnd,
	chooseFrame,
	chooseKind,
	chooseTrack,
	endAtom,
	nearAtom,
	NEARNESS,
	pieceInHandSelector,
	pieceSelector,
	stretchOf,
} from "./reel-state.ts"

/** Where on the menu a point of the screen is, if it is over it. */
function overMenu(
	x: number,
	y: number,
	disc: Disc,
): { x: number; y: number } | undefined {
	const canvas = document.querySelector(`[data-drop="menu"]`)
	const box = canvas?.getBoundingClientRect()
	if (box === undefined || x < box.left || x > box.right) return undefined
	if (y < box.top || y > box.bottom) return undefined
	return {
		x: ((x - box.left) / box.width) * menuWidth(disc),
		y: ((y - box.top) / box.height) * MENU_HEIGHT,
	}
}

/**
 * The tracks that go on the disc, to take pieces from for a menu. Run along the
 * strip to the frame, or pull the ends of a clip, then drag the picture onto
 * the menu, or press `place`.
 *
 * With a piece of the menu in hand it is that one's reel, and what is chosen
 * here is what the menu shows.
 */
export function FootageReel(): SpaElement {
	const getDisc = useGetter(discSelector) as () => Disc | undefined
	const getPiece = useGetter(pieceSelector) as () => Piece | undefined
	const getInHand = useGetter(pieceInHandSelector)
	const getNear = useGetter(nearAtom)
	const setNear = useSetter(nearAtom)
	const getEnd = useGetter(endAtom)
	const getCarried = useGetter(carriedAtom)
	const setCarried = useSetter(carriedAtom)
	let held: ((by: number) => void) | undefined

	const track = (): Track | undefined => {
		const disc = getDisc()
		return disc && trackNamed(disc, getPiece()?.track)
	}
	const at = (): number => getPiece()?.at ?? 0
	const to = (): number | undefined => getPiece()?.to
	/** The time that is looked at: the frame, or the end that was last moved. */
	const seen = (): number => (getEnd() === `to` ? (to() ?? at()) : at())
	const stretch = (): { from: number; to: number } =>
		stretchOf(track() ?? { from: 0, to: 1 }, seen(), getNear())
	const share = (time: number): string => {
		const { from, to: end } = stretch()
		const value = (time - from) / (end - from)
		return `${Math.min(1, Math.max(0, value)) * 100}%`
	}

	const strip = graspRef({
		axis: `x`,
		onPress: (event) => {
			const box = strip.now()?.getBoundingClientRect()
			if (box === undefined || !(event.target instanceof Element)) return
			// The stretch stays as it is while there is a hand on it.
			const { from, to: until } = stretch()
			const seconds = (until - from) / box.width
			const end = event.target.closest(`[data-end]`)?.getAttribute(`data-end`)
			if (end === `at` || end === `to`) {
				const start = end === `at` ? at() : (to() ?? 0)
				held = (by) => {
					const wanted = start + by * seconds
					chooseEnd(end, Math.min(until - 0.01, Math.max(from, wanted)))
				}
				return
			}
			const time = from + (event.clientX - box.left) * seconds
			const inside = to() !== undefined && time >= at() && time <= to()!
			const start = inside ? at() : time
			if (!inside) chooseFrame(time)
			held = (by) => {
				const wanted = start + by * seconds
				chooseFrame(Math.min(until - 0.01, Math.max(from, wanted)))
			}
		},
		holding: () => held !== undefined,
		onMove: (dx) => held?.(dx),
		onDrop: () => {
			held = undefined
			letGo()
		},
	})
	const picture = graspRef({
		onPress: () => {},
		holding: () => getPiece() !== undefined,
		onMove: (_dx, _dy, event) => {
			const piece = getPiece()
			if (piece === undefined || event === undefined) return
			setCarried({ piece, x: event.clientX, y: event.clientY })
		},
		onDrop: (event) => {
			const carried = getCarried()
			setCarried(undefined)
			const disc = getDisc()
			if (carried === undefined || event === undefined || disc === undefined)
				return
			const point = overMenu(event.clientX, event.clientY, disc)
			if (point !== undefined) placePiece(carried.piece, point)
		},
	})

	return (
		<footage-reel class={css.class}>
			{track() === undefined ? (
				<p>add a track to the disc, and take pictures from it here</p>
			) : (
				<>
					<reel-picture ref={picture.ref} title="drag it onto the menu">
						<img
							src={frameUrl(track()!.footage, seen(), 240)}
							alt={`${track()!.name} at ${clock(seen())}`}
							draggable={false}
						/>
					</reel-picture>
					<reel-form>
						<FormColumn>
							<FormRow label="track">
								<FormPicker
									name="reel-track"
									label="Which track"
									items={getDisc()!.tracks.map(({ name }) => name)}
									value={track()!.name}
									onChange={(name) => {
										const next = getDisc()!.tracks.find(
											(each) => each.name === name,
										)
										if (next !== undefined) chooseTrack(next)
									}}
								/>
							</FormRow>
							<FormRow label="show">
								<FormChoice
									label="One frame, or a clip that goes round"
									options={[`frame`, `clip`]}
									value={to() === undefined ? `frame` : `clip`}
									onChange={(kind) => {
										chooseKind(kind)
										letGo()
									}}
								/>
							</FormRow>
							<FormRow label={to() === undefined ? `at` : `from, to`}>
								<FormPair>
									<FormNumber
										label={
											to() === undefined ? `The frame` : `Where the clip begins`
										}
										unit="s"
										step={0.1}
										places={2}
										min={track()!.from}
										max={track()!.to}
										value={at()}
										onChange={(time) => {
											if (to() === undefined) chooseFrame(time)
											else chooseEnd(`at`, time)
										}}
										onSettle={letGo}
									/>
									{to() === undefined ? null : (
										<FormNumber
											label="Where the clip ends"
											unit="s"
											step={0.1}
											places={2}
											min={track()!.from}
											max={track()!.to}
											value={to()!}
											onChange={(time) => chooseEnd(`to`, time)}
											onSettle={letGo}
										/>
									)}
								</FormPair>
							</FormRow>
							<FormRow label={getInHand() === undefined ? `` : `in hand`}>
								{getInHand() === undefined ? (
									<ButtonRow>
										<FormButton onClick={() => placePiece(getPiece()!)}>
											place
										</FormButton>
										<FormButton onClick={() => placeBackdrop(getPiece()!)}>
											backdrop
										</FormButton>
									</ButtonRow>
								) : (
									<span>{getInHand()!.name}</span>
								)}
							</FormRow>
						</FormColumn>
					</reel-form>
					<reel-near>
						<FormChoice
							label="How much of the track the strip is of"
							options={NEARNESS}
							value={getNear()}
							onChange={(near) => setNear(near)}
						/>
						<span>
							{clock(stretch().from)} to {clock(stretch().to)}
						</span>
					</reel-near>
					<reel-strip
						ref={strip.ref}
						role="slider"
						aria-label="The frame"
						aria-valuemin={track()!.from}
						aria-valuemax={track()!.to}
						aria-valuenow={seen()}
						aria-valuetext={clock(seen())}
					>
						<FilmStrip
							footage={track()!.footage}
							from={stretch().from}
							to={stretch().to}
							count={14}
						/>
						{track()!
							.chapters.filter(
								({ at: time }) => time > stretch().from && time < stretch().to,
							)
							.map((chapter) => (
								<strip-chapter
									key={chapter.id}
									style={{ left: share(chapter.at) }}
								/>
							))}
						{to() === undefined ? (
							<strip-head style={{ left: share(at()) }} />
						) : (
							<strip-clip
								style={{
									left: share(at()),
									right: `calc(100% - ${share(to()!)})`,
								}}
							>
								<clip-end data-end="at" />
								<clip-end data-end="to" />
							</strip-clip>
						)}
					</reel-strip>
				</>
			)}
			{getCarried() === undefined ? null : (
				<img
					data-carried=""
					alt=""
					src={frameUrl(track()!.footage, getCarried()!.piece.at, 240)}
					style={{ translate: `${getCarried()!.x}px ${getCarried()!.y}px` }}
				/>
			)}
		</footage-reel>
	)
}
