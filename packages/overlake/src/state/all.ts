import type { AtomIOToken } from "atom.io"

import {
	accentChoiceAtom,
	accentSelector,
	moonPhaseSelector,
} from "./accent.ts"
import { autoCompleteAtoms } from "./auto-complete.ts"
import { dataChartAtoms } from "./data-chart.ts"
import { dataTableAtoms } from "./data-table.ts"
import { datePickerAtoms } from "./date-picker.ts"
import {
	appBarOpenAtoms,
	contextMenuAtoms,
	jumpListFromAtoms,
	jumpListOpenAtoms,
	textLengthAtoms,
} from "./disclosure.ts"
import { listPickerAtoms } from "./list-picker.ts"
import { liveTileAtoms } from "./live-tiles.ts"
import { multiselectAtoms } from "./multiselect.ts"
import { pivotAtoms } from "./pivot.ts"
import { recurringDaysAtoms } from "./recurring-days.ts"
import {
	isDarkSelector,
	locationAtom,
	schemePreferenceAtom,
	skyClockAtom,
	skyConditionSelector,
	skyDaypartSelector,
	skyPaletteSelector,
	skyReportAtoms,
	skySchemeSelector,
	sunTimesSelector,
	weatherSelector,
} from "./sky.ts"
import { starRatingAtoms } from "./star-rating.ts"
import { statusBarAtoms } from "./status-bar.ts"
import { timePickerAtoms } from "./time-picker.ts"
import { timeSpanPickerAtoms } from "./time-span-picker.ts"
import { toastAtom } from "./toast.ts"
import { turnstileAtoms } from "./turnstile.ts"

/**
 * Every state overlake's components and `followTheSky` use, to install in a
 * store of the application's own: `silo.install(overlakeStates)`. Those that
 * others are worked out from come first.
 */
export const overlakeStates: AtomIOToken[] = [
	appBarOpenAtoms,
	autoCompleteAtoms,
	contextMenuAtoms,
	dataChartAtoms,
	dataTableAtoms,
	datePickerAtoms,
	jumpListFromAtoms,
	jumpListOpenAtoms,
	listPickerAtoms,
	liveTileAtoms,
	multiselectAtoms,
	pivotAtoms,
	recurringDaysAtoms,
	starRatingAtoms,
	statusBarAtoms,
	textLengthAtoms,
	timePickerAtoms,
	timeSpanPickerAtoms,
	toastAtom,
	turnstileAtoms,
	schemePreferenceAtom,
	locationAtom,
	skyClockAtom,
	skyReportAtoms,
	skySchemeSelector,
	weatherSelector,
	sunTimesSelector,
	skyConditionSelector,
	isDarkSelector,
	skyDaypartSelector,
	skyPaletteSelector,
	accentChoiceAtom,
	accentSelector,
	moonPhaseSelector,
]
