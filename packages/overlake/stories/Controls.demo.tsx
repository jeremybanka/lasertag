import type { SpaElement } from "@atom.io/spa"
import { onMount } from "@atom.io/spa"
import { setState } from "atom.io"

import { CheckBox } from "../src/CheckBox.tsx"
import { DatePicker } from "../src/DatePicker.tsx"
import { IconButton } from "../src/IconButton.tsx"
import { LinkButton } from "../src/LinkButton.tsx"
import { ListPicker } from "../src/ListPicker.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { RadioButton } from "../src/RadioButton.tsx"
import { RangeSlider } from "../src/RangeSlider.tsx"
import { datePickerAtoms, draftOf } from "../src/state/date-picker.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"

export function Buttons(): SpaElement {
	return (
		<demo-page>
			<PageHeader application="Controls" title="buttons" />
			<demo-row>
				<PushButton>save</PushButton>
				<PushButton variant="accent">send</PushButton>
				<PushButton variant="danger">delete</PushButton>
				<PushButton disabled>disabled</PushButton>
			</demo-row>
			<PushButton stretch>sign in</PushButton>
			<demo-row>
				<IconButton icon="add" label="new" />
				<IconButton icon="search" label="search" />
				<IconButton icon="favorite" label="pin" showLabel />
				<IconButton icon="delete" label="delete" showLabel disabled />
			</demo-row>
			<LinkButton href="https://jeremybanka.com/sound-and-vision">
				read sound and vision
			</LinkButton>
		</demo-page>
	)
}

export function Inputs(): SpaElement {
	return (
		<demo-page>
			<PageHeader application="Controls" title="text" />
			<TextBox header="Name" placeholder="first and last" />
			<TextBox header="Email" type="email" defaultValue="ana@example.com" />
			<TextBox
				header="Password"
				type="password"
				defaultValue="hunter2"
				invalid="At least eight characters, please."
			/>
			<TextBox header="Message" multiline placeholder="type a message" />
			<TextBox header="Disabled" defaultValue="can't touch this" disabled />
		</demo-page>
	)
}

export function Choices(): SpaElement {
	return (
		<demo-page>
			<PageHeader application="Controls" title="choices" />
			<ToggleSwitch header="Wi-Fi networking" defaultChecked />
			<ToggleSwitch header="Flight mode" />
			<ToggleSwitch header="Location (disabled)" defaultChecked disabled />
			<ListPicker
				header="Accent color"
				name="demo-accent"
				items={[`cyan`, `magenta`, `lime`, `orange`, `violet`]}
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
		</demo-page>
	)
}

export function Dates(): SpaElement {
	return (
		<demo-phone>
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
			<demo-screen>
				<PageHeader application="Controls" title="dates" />
				<DatePicker header="Leaving" name="demo-chosen" />
			</demo-screen>
		</demo-phone>
	)
}
