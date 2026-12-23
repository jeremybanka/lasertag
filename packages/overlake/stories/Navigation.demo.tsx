import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { AccentPicker } from "../src/AccentPicker.tsx"
import { AppBar } from "../src/AppBar.tsx"
import { ContourBackdrop } from "../src/ContourBackdrop.tsx"
import { FeatherGroup } from "../src/FeatherGroup.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PanoramaItem } from "../src/PanoramaItem.tsx"
import { PanoramaView } from "../src/PanoramaView.tsx"
import { PivotView } from "../src/PivotView.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { RadioButton } from "../src/RadioButton.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { StartTile } from "../src/StartTile.tsx"
import {
	turnstileAtoms,
	turnstileBackward,
	turnstileForward,
} from "../src/state/turnstile.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { TileGrid } from "../src/TileGrid.tsx"
import { ToggleSwitch } from "../src/ToggleSwitch.tsx"
import type { PageTransition } from "../src/TurnstileView.tsx"
import { TurnstileView } from "../src/TurnstileView.tsx"
import { PageGround } from "../src/PageGround.tsx"
import {
	lastActionAtom,
	pivotLockedAtom,
	transitionKindAtom,
} from "./demo-state.ts"
import { Portrait } from "./people.tsx"
import { FACES } from "./pictures.ts"

/** Every setting: its row on the first page, and what its own page says. */
const SETTINGS: {
	page: string
	title: string
	detail: string
	about: string
	switch?: string
}[] = [
	{
		page: `sounds`,
		title: `ringtones + sounds`,
		detail: `Ringer on, vibrate on`,
		about: `What the phone plays when someone calls, and whether it shakes.`,
		switch: `Ringer`,
	},
	{
		page: `theme`,
		title: `theme`,
		detail: `Dark, with the accent you chose`,
		about: `Change your phone's background and accent color to suit your mood today, this week, or all month.`,
	},
	{
		page: `flight`,
		title: `flight mode`,
		detail: `Off`,
		about: `Turns off the phone's radios, every one of them, until you land.`,
		switch: `Flight mode`,
	},
	{
		page: `wifi`,
		title: `wi-fi`,
		detail: `Connected to studio`,
		about: `The phone joins a network it knows whenever one is in reach.`,
		switch: `Wi-Fi networking`,
	},
	{
		page: `bluetooth`,
		title: `bluetooth`,
		detail: `Off`,
		about: `While this is on, other devices nearby can find the phone.`,
		switch: `Bluetooth`,
	},
	{
		page: `lock`,
		title: `lock + wallpaper`,
		detail: `Screen times out after 1 minute`,
		about: `The picture behind the lock screen, and how long the screen waits before it sleeps.`,
	},
	{
		page: `location`,
		title: `location`,
		detail: `On`,
		about: `Applications you have allowed can ask where the phone is.`,
		switch: `Location services`,
	},
	{
		page: `date`,
		title: `date + time`,
		detail: `Set automatically`,
		about: `The network tells the phone what time it is, and where.`,
		switch: `Set automatically`,
	},
	{
		page: `keyboard`,
		title: `keyboard`,
		detail: `English`,
		about: `The languages the keyboard can type in, and what it corrects.`,
	},
	{
		page: `about`,
		title: `about`,
		detail: `More information`,
		about: `The phone's name, its software, and the people who made it.`,
	},
]

/** The pages of the Settings demo, steering the turnstile called `name`. */
function settingsPages(name: string): Record<string, () => SpaElement> {
	function SettingsHome(): SpaElement {
		const go = useSetter(turnstileAtoms, name)
		return (
			<demo-screen>
				<FeatherGroup>
					<PageHeader application="Settings" title="system" />
					{SETTINGS.map((setting) => (
						<ListRow
							key={setting.page}
							primary={setting.title}
							secondary={setting.detail}
							onClick={() => {
								go(turnstileForward(setting.page))
							}}
						/>
					))}
				</FeatherGroup>
			</demo-screen>
		)
	}
	const pages: Record<string, () => SpaElement> = { home: SettingsHome }
	for (const setting of SETTINGS) {
		pages[setting.page] = function SettingPage(): SpaElement {
			const go = useSetter(turnstileAtoms, name)
			return (
				<demo-screen>
					<FeatherGroup>
						<PageHeader application="Settings" title={setting.title} />
						{setting.switch === undefined ? null : (
							<ToggleSwitch
								header={setting.switch}
								defaultChecked={!/^off$/i.test(setting.detail)}
							/>
						)}
						<TextBlock variant="subtle">{setting.about}</TextBlock>
						{setting.page === `theme` ? (
							<AccentPicker header="Accent color" />
						) : null}
						<PushButton
							onClick={() => {
								go(turnstileBackward(`home`))
							}}
						>
							back
						</PushButton>
					</FeatherGroup>
				</demo-screen>
			)
		}
	}
	return pages
}

const TURNSTILE_PAGES = settingsPages(`demo-settings`)
const FEATHER_PAGES = settingsPages(`demo-settings-feathered`)

export function TurnstileDemo(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<TurnstileView
				name="demo-settings"
				initial="home"
				pages={TURNSTILE_PAGES}
			/>
		</demo-phone>
	)
}

export function FeatheredTurnstileDemo(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<TurnstileView
				name="demo-settings-feathered"
				initial="home"
				pages={FEATHER_PAGES}
				feather
			/>
		</demo-phone>
	)
}

function Mail(props: { from: string; subject: string }): SpaElement {
	return (
		<ListRow
			primary={props.from}
			secondary={props.subject}
			leading={<Portrait name={props.from} />}
		/>
	)
}

function AllMail(): SpaElement {
	return (
		<demo-stack>
			<Mail from="Ana Ferreira" subject="Prints are ready for Thursday" />
			<Mail from="Sana Qureshi" subject="Room booked: design review" />
			<Mail from="Kofi Mensah" subject="Re: type specimens" />
			<Mail from="Lin Wei" subject="Lunch?" />
		</demo-stack>
	)
}

function UnreadMail(): SpaElement {
	return (
		<demo-stack>
			<Mail from="Ana Ferreira" subject="Prints are ready for Thursday" />
			<Mail from="Lin Wei" subject="Lunch?" />
		</demo-stack>
	)
}

function FlaggedMail(): SpaElement {
	return (
		<demo-stack>
			<Mail from="Kofi Mensah" subject="Re: type specimens" />
		</demo-stack>
	)
}

function UrgentMail(): SpaElement {
	return <TextBlock variant="subtle">Nothing urgent. Enjoy it.</TextBlock>
}

export function PivotDemo(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<PivotView
				title="Inbox"
				items={[
					{ header: `all`, view: AllMail },
					{ header: `unread`, view: UnreadMail },
					{ header: `flagged`, view: FlaggedMail },
					{ header: `urgent`, view: UrgentMail },
				]}
			/>
		</demo-phone>
	)
}

function LockSwitch(): SpaElement {
	const getLocked = useGetter(pivotLockedAtom)
	const setLocked = useSetter(pivotLockedAtom)
	return (
		<demo-stack>
			<ToggleSwitch
				header="Hold the pivot here"
				checked={getLocked()}
				onChange={(locked) => {
					setLocked(locked)
				}}
			/>
			<TextBlock variant="subtle">
				While it is held, the other headers go and a swipe stays put, as they do
				when a list is in selection mode.
			</TextBlock>
		</demo-stack>
	)
}

function OtherItem(): SpaElement {
	return <TextBlock variant="subtle">The other item.</TextBlock>
}

const TRANSITIONS: PageTransition[] = [
	`turnstile`,
	`slide-up`,
	`slide-left`,
	`swivel`,
	`swivel-full-screen`,
	`rotate`,
]

function TransitionHome(): SpaElement {
	const go = useSetter(turnstileAtoms, `demo-transitions`)
	const getKind = useGetter(transitionKindAtom)
	const setKind = useSetter(transitionKindAtom)
	return (
		<demo-screen>
			<PageHeader application="Navigation" title="transitions" />
			<demo-stack>
				{TRANSITIONS.map((kind) => (
					<RadioButton
						key={kind}
						name="demo-transition"
						value={kind}
						checked={getKind() === kind}
						onChange={() => {
							setKind(kind)
						}}
					>
						{kind}
					</RadioButton>
				))}
			</demo-stack>
			<PushButton
				onClick={() => {
					go(turnstileForward(`detail`))
				}}
			>
				go forward
			</PushButton>
		</demo-screen>
	)
}

function TransitionDetail(): SpaElement {
	const go = useSetter(turnstileAtoms, `demo-transitions`)
	const getKind = useGetter(transitionKindAtom)
	return (
		<demo-screen>
			<PageHeader application="Navigation" title={getKind()} />
			<TextBlock variant="subtle">
				The page before finished leaving before this one began to arrive.
			</TextBlock>
			<PushButton
				onClick={() => {
					go(turnstileBackward(`home`))
				}}
			>
				go back
			</PushButton>
		</demo-screen>
	)
}

const TRANSITION_PAGES = { home: TransitionHome, detail: TransitionDetail }

/** The page transitions, one at a time. */
export function TransitionsDemo(): SpaElement {
	const getKind = useGetter(transitionKindAtom)
	return (
		<demo-phone>
			<PageGround />
			<TurnstileView
				name="demo-transitions"
				initial="home"
				pages={TRANSITION_PAGES}
				transition={getKind()}
			/>
		</demo-phone>
	)
}

/** A pivot that can be held on one item. */
export function LockedPivotDemo(): SpaElement {
	const getLocked = useGetter(pivotLockedAtom)
	return (
		<demo-phone>
			<PageGround />
			<PivotView
				title="Lockable"
				locked={getLocked()}
				items={[
					{ header: `lock`, view: LockSwitch },
					{ header: `other`, view: OtherItem },
					{ header: `another`, view: OtherItem },
				]}
			/>
		</demo-phone>
	)
}

export function PanoramaDemo(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<PanoramaView title="people" backdrop={<ContourBackdrop seed={7} />}>
				<PanoramaItem header="recent">
					<TileGrid>
						<StartTile
							title="Ana"
							image={FACES[`Ana Ferreira`]}
							sign="Ana Ferreira"
						/>
						<StartTile title="Kofi" sign="Kofi Mensah" />
						<StartTile title="Lin" image={FACES[`Lin Wei`]} sign="Lin Wei" />
						<StartTile title="Sana" sign="Sana Qureshi" />
					</TileGrid>
				</PanoramaItem>
				<PanoramaItem header="all">
					<ListRow
						primary="Ana Ferreira"
						secondary="Mobile"
						leading={<Portrait name="Ana Ferreira" />}
					/>
					<ListRow
						primary="Kofi Mensah"
						secondary="Work"
						leading={<Portrait name="Kofi Mensah" />}
					/>
					<ListRow
						primary="Lin Wei"
						secondary="Mobile"
						leading={<Portrait name="Lin Wei" />}
					/>
					<ListRow
						primary="Sana Qureshi"
						secondary="Front desk"
						leading={<Portrait name="Sana Qureshi" />}
					/>
				</PanoramaItem>
				<PanoramaItem header="what's new">
					<ListRow
						primary="Ana Ferreira"
						secondary="Posted 12 photos"
						leading={<Portrait name="Ana Ferreira" />}
					/>
					<ListRow
						primary="Lin Wei"
						secondary="Is at the letterpress"
						leading={<Portrait name="Lin Wei" />}
					/>
				</PanoramaItem>
			</PanoramaView>
		</demo-phone>
	)
}

export function AppBarDemo(): SpaElement {
	const getAction = useGetter(lastActionAtom)
	const setAction = useSetter(lastActionAtom)
	const say = (action: string) => (): void => {
		setAction(action)
	}
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Inbox" title="all" />
				<Mail from="Ana Ferreira" subject="Prints are ready for Thursday" />
				<Mail from="Sana Qureshi" subject="Room booked: design review" />
				<TextBlock variant="subtle">Last action: {getAction()}</TextBlock>
			</demo-screen>
			<AppBar
				buttons={[
					{ icon: `add`, label: `new`, onClick: say(`new`) },
					{ icon: `search`, label: `search`, onClick: say(`search`) },
					{ icon: `check`, label: `select`, onClick: say(`select`) },
					{ icon: `delete`, label: `delete`, disabled: true },
				]}
				menu={[
					{ label: `read all`, onClick: say(`read all`) },
					{ label: `folders`, onClick: say(`folders`) },
					{ label: `settings`, onClick: say(`settings`) },
				]}
			/>
		</demo-phone>
	)
}
