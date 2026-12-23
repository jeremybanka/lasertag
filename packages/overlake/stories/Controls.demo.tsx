import type { SpaElement } from "@atom.io/spa"
import { onMount, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { AccentPicker } from "../src/AccentPicker.tsx"
import { AutoCompleteBox } from "../src/AutoCompleteBox.tsx"
import { CheckBox } from "../src/CheckBox.tsx"
import { DatePicker } from "../src/DatePicker.tsx"
import { IconButton } from "../src/IconButton.tsx"
import { LinkButton } from "../src/LinkButton.tsx"
import { ListPicker } from "../src/ListPicker.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { RadioButton } from "../src/RadioButton.tsx"
import { RangeSlider } from "../src/RangeSlider.tsx"
import { RecurringDaysPicker } from "../src/RecurringDaysPicker.tsx"
import { StarRating } from "../src/StarRating.tsx"
import { datePickerAtoms, draftOf } from "../src/state/date-picker.ts"
import { timeDraftOf, timePickerAtoms } from "../src/state/time-picker.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { TimePicker } from "../src/TimePicker.tsx"
import { TimeSpanPicker } from "../src/TimeSpanPicker.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { lastActionAtom, pinnedAtom } from "./demo-state.ts"

export function Buttons(): SpaElement {
	const isPinned = useGetter(pinnedAtom)
	const setPinned = useSetter(pinnedAtom)
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Controls" title="buttons" />
			<demo-row>
				<PushButton>save</PushButton>
				<PushButton variant="accent">send</PushButton>
				<PushButton variant="danger">delete</PushButton>
				<PushButton disabled>disabled</PushButton>
			</demo-row>
			<PushButton stretch>sign in</PushButton>
			<TextBlock variant="subtle">A label is one word or two</TextBlock>
			<PushButton stretch>turn off</PushButton>
			<demo-row>
				<IconButton icon="add" label="new" />
				<IconButton icon="search" label="search" />
				<IconButton
					icon="favorite"
					label={isPinned() ? `pinned` : `pin`}
					showLabel
					pressed={isPinned()}
					onClick={() => {
						setPinned((pinned) => !pinned)
					}}
				/>
				<IconButton icon="edit" label="edit" showLabel />
				<IconButton icon="delete" label="delete" showLabel disabled />
			</demo-row>
			<LinkButton href="https://jeremybanka.com/sound-and-vision">
				read more
			</LinkButton>
		</demo-page>
	)
}

export function Inputs(): SpaElement {
	const getAction = useGetter(lastActionAtom)
	const setAction = useSetter(lastActionAtom)
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Controls" title="text" />
			<TextBox header="Name" placeholder="first and last" />
			<TextBox
				header="Email"
				type="email"
				defaultValue="ana@example.com"
				description="We send the receipt here."
			/>
			<TextBox
				header="Search"
				type="search"
				placeholder="mail, people, places"
				description={`Last search: ${getAction()}`}
				action={{
					icon: `search`,
					label: `search`,
					onClick: (text) => {
						setAction(text === `` ? `nothing yet` : text)
					},
				}}
			/>
			<AutoCompleteBox
				header="To"
				name="demo-to"
				placeholder="a name"
				filter="words"
				items={[
					`Ana Ferreira`,
					`Arjun Rao`,
					`Kirra Jones`,
					`Kofi Mensah`,
					`Lars Holm`,
					`Lin Wei`,
					`Lucía Ortiz`,
					`Studio B`,
				]}
			/>
			<TextBox
				header="Password"
				type="password"
				defaultValue="hunter2"
				invalid="At least eight characters, please."
			/>
			<TextBox
				header="Message"
				multiline
				placeholder="type a message"
				maxLength={160}
			/>
			<TextBox header="Disabled" defaultValue="can't touch this" disabled />
		</demo-page>
	)
}

export function Choices(): SpaElement {
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Controls" title="choices" />
			<ToggleSwitch header="Wi-Fi networking" defaultChecked />
			<ToggleSwitch header="Flight mode" />
			<ToggleSwitch header="Location (disabled)" defaultChecked disabled />
			<ListPicker
				header="Flag color"
				name="demo-flag"
				items={[`cyan`, `magenta`, `lime`, `orange`, `violet`]}
			/>
			<ListPicker
				header="Ringtone"
				name="demo-ringtone"
				items={[
					`Afro Funk`,
					`Beep Beep`,
					`Bubbles`,
					`Clock Tower`,
					`Cymbal Crash`,
					`Dial Up`,
					`Factory`,
					`Finch`,
					`Glass Harp`,
					`Hand Bell`,
					`Jungle`,
					`Marimba`,
					`Pulse`,
					`Ring Ring`,
					`Sonar`,
					`Tidal`,
				]}
			/>
			<demo-stack>
				<CheckBox defaultChecked>Show artist art</CheckBox>
				<CheckBox>Keep the screen on</CheckBox>
				<CheckBox disabled>Not available here</CheckBox>
			</demo-stack>
			<demo-stack>
				<TextBlock variant="subtle">Text size</TextBlock>
				<RadioButton name="demo-size" value="small">
					small
				</RadioButton>
				<RadioButton name="demo-size" value="medium" defaultChecked>
					medium
				</RadioButton>
				<RadioButton name="demo-size" value="large">
					large
				</RadioButton>
			</demo-stack>
			<RangeSlider header="Brightness" defaultValue={64} />
			<RangeSlider header="Volume (disabled)" defaultValue={30} disabled />
			<demo-stack>
				<TextBlock variant="subtle">Your rating</TextBlock>
				<StarRating label="Your rating" name="demo-rating" defaultValue={3} />
				<TextBlock variant="subtle">In halves</TextBlock>
				<StarRating label="In halves" defaultValue={3.5} half />
				<TextBlock variant="subtle">Everyone else's (read only)</TextBlock>
				<StarRating label="Average rating" value={4.5} readOnly />
			</demo-stack>
		</demo-page>
	)
}

/** The accent, and what takes it. The choice is a real one, and is kept. */
export function Accents(): SpaElement {
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Settings" title="accent" />
			<AccentPicker header="Accent color" />
			<ToggleSwitch header="Wi-Fi networking" defaultChecked />
			<RangeSlider header="Brightness" defaultValue={64} />
			<demo-stack>
				<CheckBox defaultChecked>Show artist art</CheckBox>
				<RadioButton name="demo-reach" value="near" defaultChecked>
					nearby
				</RadioButton>
			</demo-stack>
			<demo-row>
				<PushButton variant="accent">send</PushButton>
				<PushButton>cancel</PushButton>
			</demo-row>
			<TextBlock variant="accent">In the accent color</TextBlock>
		</demo-page>
	)
}

export function Dates(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Controls" title="dates" />
				<DatePicker
					header="Leaving"
					name="demo-leaving"
					defaultValue="2026-12-04"
				/>
				<DatePicker
					header="Returning"
					name="demo-returning"
					defaultValue="2026-12-18"
				/>
				<DatePicker
					header="Born (disabled)"
					defaultValue="1984-02-29"
					disabled
				/>
			</demo-screen>
		</demo-phone>
	)
}

/** The date picker with its page already open, as a touch leaves it. */
export function DatePage(): SpaElement {
	onMount(() => {
		setState(datePickerAtoms, `demo-chosen`, {
			open: true,
			value: `2026-12-04`,
			draft: draftOf({ year: 2026, month: 12, day: 4 }),
		})
	})
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Controls" title="dates" />
				<DatePicker header="Leaving" name="demo-chosen" />
			</demo-screen>
		</demo-phone>
	)
}

export function Times(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Controls" title="times" />
				<TimePicker
					header="Alarm"
					name="demo-alarm"
					defaultValue="06:45"
					clock={12}
				/>
				<TimePicker
					header="Departure (24-hour)"
					name="demo-departure"
					defaultValue="18:30"
					clock={24}
				/>
				<TimePicker
					header="Quiet hours (disabled)"
					defaultValue="22:00"
					clock={12}
					disabled
				/>
			</demo-screen>
		</demo-phone>
	)
}

/** The pickers an alarm needs, together on one page. */
export function Alarms(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Alarms" title="new alarm" />
				<TimePicker
					header="Time"
					name="demo-wake"
					defaultValue="06:45"
					clock={12}
				/>
				<RecurringDaysPicker
					header="Repeats"
					name="demo-repeats"
					defaultValue={[1, 2, 3, 4, 5]}
				/>
				<TimeSpanPicker
					header="Sleep timer"
					name="demo-sleep"
					defaultValue={5400}
					seconds={false}
				/>
				<TimeSpanPicker header="Timer" name="demo-timer" defaultValue={330} />
			</demo-screen>
		</demo-phone>
	)
}

/** The time picker with its page already open, as a touch leaves it. */
export function TimePage(): SpaElement {
	onMount(() => {
		setState(timePickerAtoms, `demo-time-chosen`, {
			open: true,
			value: `06:45`,
			draft: timeDraftOf({ hour: 6, minute: 45 }, 12),
		})
	})
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Controls" title="times" />
				<TimePicker header="Alarm" name="demo-time-chosen" clock={12} />
			</demo-screen>
		</demo-phone>
	)
}
