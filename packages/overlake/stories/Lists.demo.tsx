import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import type { AccentHue } from "../src/colorclock.ts"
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
import { art } from "./art.ts"

function contact(name: string, detail: string, hue: AccentHue): () => Children {
	return () => (
		<ListRow
			primary={name}
			secondary={detail}
			leading={<ContactAvatar name={name} hue={hue} />}
		/>
	)
}

export function People(): SpaElement {
	return (
		<demo-phone>
			<demo-screen>
				<PageHeader application="People" title="all" />
				<LongList
					groups={[
						{
							label: `a`,
							rows: [
								contact(`Ana Ferreira`, `Mobile`, `magenta`),
								contact(`Arjun Rao`, `Work`, `teal`),
							],
						},
						{
							label: `k`,
							rows: [
								contact(`Kofi Mensah`, `Work`, `orange`),
								contact(`Kirra Jones`, `Home`, `violet`),
							],
						},
						{
							label: `l`,
							rows: [
								contact(`Lin Wei`, `Mobile`, `green`),
								contact(`Lucía Ortiz`, `Mobile`, `red`),
								contact(`Lars Holm`, `Work`, `blue`),
							],
						},
						{
							label: `s`,
							rows: [contact(`Studio B`, `Front desk`, `cyan`)],
						},
					]}
				/>
			</demo-screen>
		</demo-phone>
	)
}

function line(primary: string, secondary: string): () => Children {
	return () => <ListRow primary={primary} secondary={secondary} />
}

export function Expanders(): SpaElement {
	return (
		<demo-page>
			<PageHeader application="Lists" title="expander" />
			<ExpanderView
				header="design review"
				detail="4 messages, 1 unread"
				open
				items={[
					line(`Ana Ferreira`, `Prints are ready for Thursday`),
					line(`Kofi Mensah`, `Re: type specimens`),
					line(`Lin Wei`, `I can bring the loupe`),
					line(`Studio B`, `Room booked`),
				]}
			/>
			<ExpanderView
				header="lunch"
				detail="2 messages"
				items={[
					line(`Lin Wei`, `Lunch?`),
					line(`Ana Ferreira`, `Yes. The usual place.`),
				]}
			/>
		</demo-page>
	)
}

export function Badges(): SpaElement {
	return (
		<demo-page>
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
				<ContactAvatar name="Ana Ferreira" hue="magenta" />
				<ContactAvatar name="Kofi Mensah" size="medium" hue="orange" />
				<ContactAvatar
					name="Lin Wei"
					size="medium"
					image={art(`green`, `flava`)}
				/>
				<ContactAvatar name="Studio B" size="large" />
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
	{ id: `2`, primary: `Studio B`, secondary: `Room booked: design review` },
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
			<demo-screen>
				<PageHeader application="Inbox" title="all" />
				<MultiselectList label="Inbox" name="demo-inbox" items={INBOX} />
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
