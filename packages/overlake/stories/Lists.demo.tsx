import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { AppBar } from "../src/AppBar.tsx"
import { ContactAvatar } from "../src/ContactAvatar.tsx"
import { CountBadge } from "../src/CountBadge.tsx"
import { ExpanderView } from "../src/ExpanderView.tsx"
import { GroupHeader } from "../src/GroupHeader.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { LongList } from "../src/LongList.tsx"
import { MultiselectList } from "../src/MultiselectList.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { multiselectAtoms, setSelecting } from "../src/state/multiselect.ts"
import { TextBlock } from "../src/TextBlock.tsx"
import { PageGround } from "../src/PageGround.tsx"
import { Portrait } from "./people.tsx"
import { FACES } from "./pictures.ts"

function contact(name: string, detail: string): () => Children {
	return () => (
		<ListRow
			primary={name}
			secondary={detail}
			leading={<Portrait name={name} />}
		/>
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

export function Badges(): SpaElement {
	return (
		<demo-page>
			<PageGround />
			<PageHeader application="Lists" title="marks" />
			<TextBlock variant="subtle">Group headers</TextBlock>
			<demo-row>
				<GroupHeader label="a" />
				<GroupHeader label="#" />
				<GroupHeader label="today" />
			</demo-row>
			<TextBlock variant="subtle">Counts</TextBlock>
			<demo-row>
				<CountBadge count={3} label="3 unread" />
				<CountBadge count={27} />
				<CountBadge count="99+" />
				<CountBadge count="new" />
			</demo-row>
			<TextBlock variant="subtle">People are squares</TextBlock>
			<demo-row>
				<ContactAvatar name="Ana Ferreira" image={FACES[`Ana Ferreira`]} />
				<ContactAvatar name="Kofi Mensah" size="medium" />
				<ContactAvatar name="Lin Wei" size="medium" image={FACES[`Lin Wei`]} />
				<ContactAvatar name="Sana Qureshi" size="large" />
			</demo-row>
		</demo-page>
	)
}

const INBOX = [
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

/**
 * Mail that can be checked: a touch on a row's left edge, or the select
 * button, brings the check boxes out, and the bar's buttons follow.
 */
export function Selection(): SpaElement {
	const getList = useGetter(multiselectAtoms, `demo-inbox`)
	const setList = useSetter(multiselectAtoms, `demo-inbox`)
	return (
		<demo-phone>
			<PageGround />
			<demo-screen>
				<PageHeader application="Inbox" title="all" />
				<MultiselectList
					label="Inbox"
					name="demo-inbox"
					items={INBOX.map((mail) => ({
						...mail,
						leading: <Portrait name={mail.primary} />,
					}))}
				/>
				<TextBlock variant="subtle">
					{getList().selecting
						? `${getList().selected.length} checked`
						: `Touch a row's left edge to check it.`}
				</TextBlock>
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
