import { atom, selector } from "atom.io"
import { storageSync } from "atom.io/web"

import type { AccentChoice, AccentName } from "../accent.ts"
import { ACCENT_CHOICES, accentAt } from "../accent.ts"
import type { MoonPhase } from "../moon.ts"
import { moonPhase } from "../moon.ts"
import { forgivingStorage } from "./kept.ts"
import { skyClockAtom } from "./sky.ts"

/**
 * The accent the person chose, kept between visits. It is the moon's until
 * they choose another. `followTheSky` puts it on the page.
 */
export const accentChoiceAtom = atom<AccentChoice>({
	key: `overlakeAccentChoice`,
	default: `moon`,
	effects: [
		storageSync<AccentChoice>(
			forgivingStorage,
			{
				stringify: (choice) => choice,
				// An accent there is no longer is as good as none chosen.
				parse: (kept) =>
					ACCENT_CHOICES.find((choice) => choice === kept) ?? `moon`,
			},
			`overlake:accent`,
		),
	],
})

/** The accent to paint with now: the choice, or the stage the moon is in. */
export const accentSelector = selector<AccentName>({
	key: `overlakeAccent`,
	get: ({ get }) => accentAt(get(accentChoiceAtom), get(skyClockAtom)),
})

/** The phase of the moon, by the clock the sky is painted for. */
export const moonPhaseSelector = selector<MoonPhase>({
	key: `overlakeMoonPhase`,
	get: ({ get }) => moonPhase(get(skyClockAtom)),
})
