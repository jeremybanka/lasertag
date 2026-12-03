import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { ContextMenu } from "../src/ContextMenu.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { MessageBox } from "../src/MessageBox.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { ProgressBar } from "../src/ProgressBar.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { raiseToast, toastAtom } from "../src/state/toast.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { ToastBanner } from "../src/ToastBanner.tsx"
import { lastActionAtom, messageBoxOpenAtom } from "./demo-state.ts"

export function Progress(): SpaElement {
	return (
		<demo-page>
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
				<ListRow primary="Ana Ferreira" secondary="Mobile" />
			</ContextMenu>
			<ContextMenu
				items={[
					{ label: `pin to start`, onSelect: say(`pin Kofi`) },
					{ label: `edit`, disabled: true },
					{ label: `delete`, onSelect: say(`delete Kofi`) },
				]}
			>
				<ListRow primary="Kofi Mensah" secondary="Work" />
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
