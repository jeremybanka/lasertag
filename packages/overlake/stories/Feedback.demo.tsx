import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { ContextMenu } from "../src/ContextMenu.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { MessageBox } from "../src/MessageBox.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { LoadingText } from "../src/LoadingText.tsx"
import { ProgressBar } from "../src/ProgressBar.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { raiseToast, toastAtom } from "../src/state/toast.ts"
import { StatusBar } from "../src/StatusBar.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { ToastBanner } from "../src/ToastBanner.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { CheckBox } from "../src/CheckBox.tsx"
import { lastActionAtom, messageBoxKindAtom } from "./demo-state.ts"
import { Portrait } from "./people.tsx"

export function Progress(): SpaElement {
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Feedback" title="progress" />
			<TextBlock variant="subtle">Working, for an unknown while</TextBlock>
			<ProgressBar label="Loading" />
			<TextBlock variant="subtle">A third of the way</TextBlock>
			<ProgressBar label="Downloading" value={35} />
			<TextBlock variant="subtle">Nearly there</TextBlock>
			<ProgressBar label="Installing" value={88} />
			<TextBlock variant="subtle">Named, with how far along it is</TextBlock>
			<ProgressBar label="Downloading Night Bus" value={62} captioned />
			<ProgressBar label="Looking for updates" captioned />
			<TextBlock variant="subtle">Stopped: paused, and failed</TextBlock>
			<ProgressBar
				label="Downloading Panorama"
				value={41}
				captioned
				stopped="paused"
			/>
			<ProgressBar
				label="Sending to Ana Ferreira"
				value={17}
				captioned
				stopped="failed"
			/>
		</demo-page>
	)
}

/** What holds the place of text on its way, beside the text itself. */
export function LoadingTextDemo(): SpaElement {
	const letter = `The winter timetable begins on Sunday. Night trains leave a quarter of an hour later than they did, and the Quayside line has two more.`
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Feedback" title="loading text" />
			<TextBlock variant="subtle">
				A figure: the fallback, and the real one
			</TextBlock>
			<TextBlock variant="title-1">
				<LoadingText loading>0.0</LoadingText>
			</TextBlock>
			<TextBlock variant="title-1">
				<LoadingText loading={false}>91.4</LoadingText>
			</TextBlock>
			<TextBlock variant="subtle">Words, as bars</TextBlock>
			<TextBlock>
				<LoadingText loading look="bars">
					{letter}
				</LoadingText>
			</TextBlock>
			<TextBlock>
				<LoadingText loading={false} look="bars">
					{letter}
				</LoadingText>
			</TextBlock>
			<TextBlock variant="subtle">Not coming: the bars are still</TextBlock>
			<TextBlock>
				<LoadingText loading look="bars" stopped>
					{letter}
				</LoadingText>
			</TextBlock>
		</demo-page>
	)
}

/**
 * The status bar in its three states: at rest with only the clock, with the
 * indicators out (a tap brings them for eight seconds), and as a progress
 * indicator.
 */
export function StatusBarDemo(): SpaElement {
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Feedback" title="status bar" />
			<TextBlock variant="subtle">At rest. Tap it for the indicators</TextBlock>
			<StatusBar
				time="09:41"
				clock={12}
				signal={4}
				network="3G"
				wifi={3}
				battery={72}
			/>
			<TextBlock variant="subtle">Indicators out</TextBlock>
			<StatusBar
				time="09:41"
				clock={12}
				signal={2}
				network="H"
				wifi={1}
				battery={18}
				charging
				pinned
			/>
			<TextBlock variant="subtle">Progress indicator</TextBlock>
			<StatusBar
				time="09:41"
				clock={12}
				battery={72}
				progress={{ text: `Syncing mail…` }}
			/>
			<TextBlock variant="subtle">Progress with a value</TextBlock>
			<StatusBar
				time="09:41"
				clock={12}
				battery={72}
				progress={{ text: `Downloading 3 of 8`, value: 38 }}
			/>
			<TextBlock variant="subtle">Keeping its own time</TextBlock>
			<StatusBar signal={5} battery={100} />
			<TextBlock variant="subtle">Where it lives: over a page</TextBlock>
			<demo-phone>
				<PageGround />
				<StatusBar
					time="09:41"
					clock={12}
					signal={4}
					network="3G"
					wifi={3}
					battery={72}
					progress={{ text: `Syncing mail…`, value: 60 }}
				/>
				<demo-screen>
					<PageHeader application="Mail" title="inbox" />
					<ListRow
						primary="Ana Ferreira"
						secondary="Are we still on for six?"
						leading={<Portrait name="Ana Ferreira" />}
					/>
					<ListRow
						primary="Kofi Mensah"
						secondary="Sheet 14, with the winter closures"
						leading={<Portrait name="Kofi Mensah" />}
					/>
				</demo-screen>
			</demo-phone>
		</demo-page>
	)
}

export function MessageBoxDemo(): SpaElement {
	const getKind = useGetter(messageBoxKindAtom)
	const setKind = useSetter(messageBoxKindAtom)
	const getAction = useGetter(lastActionAtom)
	const setAction = useSetter(lastActionAtom)
	const answer = (action: string) => (): void => {
		setAction(action)
		setKind(null)
	}
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Feedback" title="message box" />
			<demo-row>
				<PushButton
					onClick={() => {
						setKind(`delete`)
					}}
				>
					delete thread
				</PushButton>
				<PushButton
					onClick={() => {
						setKind(`notice`)
					}}
				>
					one answer
				</PushButton>
				<PushButton
					onClick={() => {
						setKind(`terms`)
					}}
				>
					long one
				</PushButton>
			</demo-row>
			<TextBlock variant="subtle">Last answer: {getAction()}</TextBlock>
			<MessageBox
				open={getKind() === `delete`}
				title="Messaging"
				caption="Delete thread?"
				message="The whole conversation with Ana Ferreira will be deleted from your phone."
				actions={[
					{ label: `delete`, variant: `danger`, onClick: answer(`delete`) },
					{ label: `cancel`, onClick: answer(`cancel`) },
				]}
				onDismiss={answer(`dismissed`)}
			/>
			<MessageBox
				open={getKind() === `notice`}
				title="Phone"
				caption="No service"
				message="Calls and messages will go out when the phone finds a network again."
				actions={[{ label: `ok`, onClick: answer(`ok`) }]}
				onDismiss={answer(`dismissed`)}
			/>
			<MessageBox
				open={getKind() === `terms`}
				title="Marketplace"
				caption="Let this app use your location?"
				message="Night Bus uses where you are to find the nearest stop and the next three departures from it. It reads your location only while it is open, keeps none of it, and sends none of it anywhere but the timetable service. You can turn this off at any time in settings, under location."
				actions={[
					{ label: `allow`, variant: `accent`, onClick: answer(`allow`) },
					{ label: `not now`, onClick: answer(`not now`) },
				]}
				onDismiss={answer(`dismissed`)}
			>
				<CheckBox>Don't ask me again for this app</CheckBox>
			</MessageBox>
		</demo-page>
	)
}

export function ToastDemo(): SpaElement {
	const setToast = useSetter(toastAtom)
	return (
		<demo-phone>
			<PageGround />
			<ToastBanner duration={6000} />
			<demo-screen>
				<PageHeader application="Feedback" title="toast" />
				<PushButton
					onClick={() => {
						setToast(
							raiseToast(`Messaging`, `Ana: are we still on for six?`, `mail`),
						)
					}}
				>
					get message
				</PushButton>
				<PushButton
					onClick={() => {
						setToast(
							raiseToast(`Calendar`, `Design review in 15 minutes`, `clock`),
						)
					}}
				>
					remind me
				</PushButton>
				<PushButton
					onClick={() => {
						setToast(
							raiseToast(
								`Night Bus`,
								`The 49 is running eleven minutes late from Pine and Broadway`,
							),
						)
					}}
				>
					no glyph
				</PushButton>
			</demo-screen>
		</demo-phone>
	)
}

export function ContextMenuDemo(): SpaElement {
	const getAction = useGetter(lastActionAtom)
	const setAction = useSetter(lastActionAtom)
	const say = (action: string) => (): void => {
		setAction(action)
	}
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Feedback" title="context menu" />
			<TextBlock variant="subtle">
				Press and hold a row, or right-click it.
			</TextBlock>
			<ContextMenu
				items={[
					{ label: `pin`, onSelect: say(`pin Ana`) },
					{ label: `edit`, onSelect: say(`edit Ana`) },
					{ label: `delete`, onSelect: say(`delete Ana`) },
				]}
			>
				<ListRow
					primary="Ana Ferreira"
					secondary="Mobile"
					leading={<Portrait name="Ana Ferreira" />}
				/>
			</ContextMenu>
			<ContextMenu
				items={[
					{ label: `pin`, onSelect: say(`pin Kofi`) },
					{ label: `edit`, disabled: true },
					{ label: `delete`, onSelect: say(`delete Kofi`) },
				]}
			>
				<ListRow
					primary="Kofi Mensah"
					secondary="Work"
					leading={<Portrait name="Kofi Mensah" />}
				/>
			</ContextMenu>
			<ContextMenu
				trigger="press"
				items={[
					{ label: `newest first`, onSelect: say(`sort newest`) },
					{ label: `oldest first`, onSelect: say(`sort oldest`) },
				]}
			>
				<PushButton>sort by</PushButton>
			</ContextMenu>
			<TextBlock variant="subtle">Last action: {getAction()}</TextBlock>
		</demo-page>
	)
}
