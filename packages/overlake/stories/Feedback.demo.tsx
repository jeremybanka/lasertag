import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { ContextMenu } from "../src/ContextMenu.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { MessageBox } from "../src/MessageBox.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { ProgressBar } from "../src/ProgressBar.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { raiseToast, toastAtom } from "../src/state/toast.ts"
import { StatusBar } from "../src/StatusBar.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { ToastBanner } from "../src/ToastBanner.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { lastActionAtom, messageBoxOpenAtom } from "./demo-state.ts"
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
				progress={{ text: `Syncing mail...` }}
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
		</demo-page>
	)
}

export function MessageBoxDemo(): SpaElement {
	const isOpen = useGetter(messageBoxOpenAtom)
	const setOpen = useSetter(messageBoxOpenAtom)
	const getAction = useGetter(lastActionAtom)
	const setAction = useSetter(lastActionAtom)
	const answer = (action: string) => (): void => {
		setAction(action)
		setOpen(false)
	}
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Feedback" title="message box" />
			<PushButton
				onClick={() => {
					setOpen(true)
				}}
			>
				delete thread
			</PushButton>
			<TextBlock variant="subtle">Last answer: {getAction()}</TextBlock>
			<MessageBox
				open={isOpen()}
				title="Messaging"
				caption="Delete thread?"
				message="The whole conversation with Ana Ferreira will be deleted from your phone."
				actions={[
					{ label: `delete`, onClick: answer(`delete`) },
					{ label: `cancel`, onClick: answer(`cancel`) },
				]}
				onDismiss={answer(`dismissed`)}
			/>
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
					{ label: `pin to start`, onSelect: say(`pin Ana`) },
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
					{ label: `pin to start`, onSelect: say(`pin Kofi`) },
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
