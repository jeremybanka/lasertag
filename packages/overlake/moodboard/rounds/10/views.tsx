import type { SpaElement } from "@atom.io/spa"

import { CheckBox } from "../../../src/CheckBox.tsx"
import { LinkButton } from "../../../src/LinkButton.tsx"
import { PageGround } from "../../../src/PageGround.tsx"
import { PageHeader } from "../../../src/PageHeader.tsx"
import { PushButton } from "../../../src/PushButton.tsx"
import { RadioButton } from "../../../src/RadioButton.tsx"
import { RangeSlider } from "../../../src/RangeSlider.tsx"
import { TextBlock } from "../../../src/TextBlock.tsx"
import { TextBox } from "../../../src/TextBox.tsx"
import { ToggleSwitch } from "../../../src/ToggleSwitch.tsx"
import {
	PostRoomOpen,
	RidershipMonth,
} from "../../../stories/Templates.demo.tsx"
import { StartScreen } from "../../../stories/Tiles.demo.tsx"
import type { ViewName } from "./cards.ts"

function Settings(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Settings" title="sound" />
				<ToggleSwitch header="Ringer" defaultChecked />
				<ToggleSwitch header="Vibrate" />
				<RangeSlider header="Volume" defaultValue={64} />
				<demo-stack>
					<TextBlock variant="subtle">Ring for</TextBlock>
					<RadioButton name="ring" value="all" defaultChecked>
						everyone
					</RadioButton>
					<RadioButton name="ring" value="some">
						people I know
					</RadioButton>
				</demo-stack>
				<CheckBox defaultChecked>Key press sounds</CheckBox>
				<demo-row>
					<PushButton variant="accent">save</PushButton>
					<PushButton>cancel</PushButton>
				</demo-row>
				<LinkButton href="#">more sounds</LinkButton>
			</demo-screen>
		</demo-phone>
	)
}

function SignIn(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Overlake" title="sign in" />
				<TextBox
					header="Email"
					type="email"
					defaultValue="ana@example.com"
					description="The one you signed up with."
				/>
				<TextBox
					header="Password"
					type="password"
					defaultValue="hunter2"
					invalid="At least eight characters, please."
				/>
				<ToggleSwitch header="Stay signed in" defaultChecked />
				<demo-row>
					<PushButton variant="accent">sign in</PushButton>
					<PushButton variant="danger">forget me</PushButton>
				</demo-row>
				<LinkButton href="#">reset password</LinkButton>
			</demo-screen>
		</demo-phone>
	)
}

function Picker(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Settings" title="theme" />
				<TextBlock variant="subtle">Accent color</TextBlock>
				<accent-board />
				<ToggleSwitch header="Follow the sky" defaultChecked />
			</demo-screen>
		</demo-phone>
	)
}

function Board(): SpaElement {
	return (
		<accent-page>
			<PageGround />
			<accent-board />
		</accent-page>
	)
}

export const VIEWS: Record<ViewName, () => SpaElement> = {
	month: Board,
	picker: Picker,
	post: PostRoomOpen,
	report: RidershipMonth,
	settings: Settings,
	signin: SignIn,
	skies: Board,
	start: StartScreen,
}
