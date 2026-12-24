import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { atom } from "atom.io"

import { AppBar } from "../src/AppBar.tsx"
import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { CountBadge } from "../src/CountBadge.tsx"
import { ExpanderView } from "../src/ExpanderView.tsx"
import { GroupHeader } from "../src/GroupHeader.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { LongList } from "../src/LongList.tsx"
import { MultiselectList } from "../src/MultiselectList.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { multiselectAtoms, setSelecting } from "../src/state/multiselect.ts"
import { StartTile } from "../src/StartTile.tsx"
import { MetroIcon } from "../src/MetroIcon.tsx"
import { TileGrid } from "../src/TileGrid.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { lastActionAtom } from "./demo-state.ts"
import { Portrait } from "./people.tsx"
import { FACES } from "./pictures.ts"
import { SigilRename } from "./SigilRename.tsx"

function contact(name: string, detail: string): () => Children {
	return () => (
		<ListRow
			primary={name}
			secondary={detail}
			leading={<Portrait name={name} />}
		/>
	)
}

/** Somebody has a new name, and is offered the sigil that goes with it. */
export function NewName(): SpaElement {
	return (
		<demo-stack>
			<SigilRename />
		</demo-stack>
	)
}

export function People(): SpaElement {
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="People" title="all" />
				<LongList
					groups={[
						{
							label: `a`,
							rows: [
								contact(`Ana Ferreira`, `Mobile`),
								contact(`Arjun Rao`, `Work`),
							],
						},
						{
							label: `k`,
							rows: [
								contact(`Kofi Mensah`, `Work`),
								contact(`Kirra Jones`, `Home`),
							],
						},
						{
							label: `l`,
							rows: [
								contact(`Lin Wei`, `Mobile`),
								contact(`Lucía Ortiz`, `Mobile`),
								contact(`Lars Holm`, `Work`),
							],
						},
						{
							label: `s`,
							rows: [contact(`Sana Qureshi`, `Front desk`)],
						},
					]}
				/>
			</demo-screen>
		</demo-phone>
	)
}

export function Expanders(): SpaElement {
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Lists" title="expander" />
			<ExpanderView header="design review" detail="4 messages, 1 unread" open>
				<ListRow
					primary="Ana Ferreira"
					secondary="Prints are ready for Thursday"
					leading={<Portrait name="Ana Ferreira" />}
				/>
				<ListRow
					primary="Kofi Mensah"
					secondary="Re: type specimens"
					leading={<Portrait name="Kofi Mensah" />}
				/>
				<ListRow
					primary="Lin Wei"
					secondary="I can bring the loupe"
					leading={<Portrait name="Lin Wei" />}
				/>
				<ListRow
					primary="Sana Qureshi"
					secondary="Room booked"
					leading={<Portrait name="Sana Qureshi" />}
				/>
			</ExpanderView>
			<ExpanderView header="lunch" detail="2 messages">
				<ListRow
					primary="Lin Wei"
					secondary="Lunch?"
					leading={<Portrait name="Lin Wei" />}
				/>
				<ListRow
					primary="Ana Ferreira"
					secondary="Yes. The usual place."
					leading={<Portrait name="Ana Ferreira" />}
				/>
			</ExpanderView>
		</demo-page>
	)
}

/** The small marks, alone and then where they are used. */
export function Badges(): SpaElement {
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Lists" title="marks" />
			<TextBlock variant="subtle">
				Group headers: a letter, a sign, a word
			</TextBlock>
			<demo-row>
				<GroupHeader label="a" />
				<GroupHeader label="#" />
				<GroupHeader label="today" />
			</demo-row>
			<TextBlock variant="subtle">
				Counts: one figure, two, too many, a word
			</TextBlock>
			<demo-row>
				<CountBadge count={3} label="3 unread" />
				<CountBadge count={27} />
				<CountBadge count="99+" />
				<CountBadge count="new" />
			</demo-row>
			<TextBlock variant="subtle">
				People are squares: a picture, or the sign made from the name
			</TextBlock>
			<demo-row>
				<ContactAvatar name="Ana Ferreira" image={FACES[`Ana Ferreira`]} />
				<ContactAvatar name="Kofi Mensah" />
				<ContactAvatar name="Lin Wei" size="medium" image={FACES[`Lin Wei`]} />
				<ContactAvatar name="Kofi Mensah" size="medium" />
				<ContactAvatar name="Sana Qureshi" size="large" />
			</demo-row>
			<TextBlock variant="subtle">Where they go</TextBlock>
			<demo-stack>
				<GroupHeader label="today" />
				<ListRow
					primary="Ana Ferreira"
					secondary="Prints are ready for Thursday"
					leading={<Portrait name="Ana Ferreira" />}
					trailing={<CountBadge count={3} label="3 unread" />}
				/>
				<ListRow
					primary="Kofi Mensah"
					secondary="Re: type specimens"
					leading={<Portrait name="Kofi Mensah" />}
					trailing={<CountBadge count="new" />}
				/>
				<ListRow
					primary="Lin Wei"
					secondary="Lunch?"
					leading={<Portrait name="Lin Wei" />}
				/>
			</demo-stack>
			<TileGrid>
				<StartTile title="Messaging" count={3}>
					<MetroIcon name="mail" />
				</StartTile>
				<StartTile title="Sana" sign="Sana Qureshi" count={12} />
			</TileGrid>
		</demo-page>
	)
}

type Mail = { id: string; primary: string; secondary: string }

const INBOX: Mail[] = [
	{
		id: `1`,
		primary: `Ana Ferreira`,
		secondary: `Prints are ready for Thursday`,
	},
	{ id: `2`, primary: `Sana Qureshi`, secondary: `Room booked: design review` },
	{ id: `3`, primary: `Kofi Mensah`, secondary: `Re: the station posters` },
	{ id: `4`, primary: `Lin Wei`, secondary: `Type specimen, second round` },
	{ id: `5`, primary: `Lars Holm`, secondary: `Lunch on Thursday?` },
]

/** The mail still in the multiselect demo's inbox. */
const inboxAtom = atom<Mail[]>({ key: `inbox`, default: INBOX })

/**
 * Mail that can be checked: a touch on a row's left edge, or the select
 * button, brings the check boxes out, and the bar's buttons follow. A touch
 * on a row opens it, and delete takes the checked rows away.
 */
export function Selection(): SpaElement {
	const getList = useGetter(multiselectAtoms, `demo-inbox`)
	const setList = useSetter(multiselectAtoms, `demo-inbox`)
	const getInbox = useGetter(inboxAtom)
	const setInbox = useSetter(inboxAtom)
	const getAction = useGetter(lastActionAtom)
	const setAction = useSetter(lastActionAtom)
	const said = (): string => {
		if (!getList().selecting) {
			return getAction() === `nothing yet`
				? `Touch a row to open it, or its left edge to check it.`
				: getAction()
		}
		const count = getList().selected.length
		return count === 1 ? `1 checked` : `${count} checked`
	}
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Inbox" title="all" />
				<MultiselectList
					label="Inbox"
					name="demo-inbox"
					items={getInbox().map((mail) => ({
						...mail,
						leading: <Portrait name={mail.primary} />,
					}))}
					onOpen={(id) => {
						const mail = getInbox().find((each) => each.id === id)
						if (mail) setAction(`Opened ${mail.primary}: ${mail.secondary}`)
					}}
				/>
				{getInbox().length === 0 ? (
					<PushButton
						onClick={() => {
							setInbox(INBOX)
							setAction(`nothing yet`)
						}}
					>
						restore mail
					</PushButton>
				) : null}
				<TextBlock variant="subtle">{said()}</TextBlock>
			</demo-screen>
			<AppBar
				name="demo-inbox-bar"
				buttons={
					getList().selecting
						? [
								{
									icon: `delete`,
									label: `delete`,
									disabled: getList().selected.length === 0,
									onClick: () => {
										const gone = getList().selected
										setInbox((inbox) =>
											inbox.filter((mail) => !gone.includes(mail.id)),
										)
										setAction(
											gone.length === 1
												? `Deleted 1 message`
												: `Deleted ${gone.length} messages`,
										)
										setList(setSelecting(false))
									},
								},
								{
									icon: `close`,
									label: `cancel`,
									onClick: () => {
										setList(setSelecting(false))
									},
								},
							]
						: [
								{
									icon: `check`,
									label: `select`,
									onClick: () => {
										setList(setSelecting(true))
									},
								},
							]
				}
			/>
		</demo-phone>
	)
}
