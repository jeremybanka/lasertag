// cspell:ignore Northfield
import { IconButton } from "../src/IconButton.tsx"
import { ListRow } from "../src/ListRow.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import type { ChapterText } from "./chapters.ts"
import { ColumnSketch } from "./ColumnSketch.tsx"
import { PaperSketch } from "./PaperSketch.tsx"
import { PhoneSketch } from "./PhoneSketch.tsx"
import { WrongButton } from "./WrongButton.tsx"
import { WrongText } from "./WrongText.tsx"

const LETTER = {
	title: `Ana Ferreira`,
	lines: [
		`The last changes to the winter timetable are in.`,
		`The night mail now leaves at 23:15, and the lift at Quayside is mended.`,
	],
}
const LETTERS = {
	title: `letters`,
	lines: [`Ana Ferreira, the winter timetable`, `Kofi Mensah, the lift again`],
}
const SENT = {
	title: `sent`,
	lines: [`To Lars Holm, about Friday`, `To Lin Wei, the new posters`],
}

const commands = () => (
	<>
		<IconButton icon="edit" label="answer" />
		<IconButton icon="delete" label="throw out" />
	</>
)
const phonePeople = () => (
	<>
		<ListRow primary="Ana Ferreira" secondary="The winter timetable" />
		<ListRow primary="Kofi Mensah" secondary="The lift again" />
		<ListRow primary="Lin Wei" secondary="The new posters" />
	</>
)
const question = () => (
	<>
		<TextBlock variant="title-2">Send to these three?</TextBlock>
		<ButtonLine>
			<PushButton variant="accent">send</PushButton>
			<PushButton>go back</PushButton>
		</ButtonLine>
	</>
)

export const ROOM: ChapterText<`room`> = {
	opening: [
		`The same page may be on a phone, in half a window, or on a wall. It is one design each time, with more or less of it in view.`,
		`overlake decides two things apart. How much room there is belongs to the layout. Whether there is a keyboard, or a finger, belongs to the device.`,
	],
	rules: {
		box: {
			why: [
				`A window says how big the window is, and not how much of it a list has been given. The same list may have all of a phone or a third of a desk, and it should be right in both without being told which.`,
			],
			well: {
				see: `The list has less than half of the window, so it shows one column.`,
				draw: () => (
					<ColumnSketch
						columns={[
							{ ...LETTER, share: 60 },
							{ ...LETTERS, share: 40 },
						]}
					/>
				),
			},
			badly: {
				see: `The window is wide, so the list set itself in two, in room for one.`,
				draw: () => (
					<ColumnSketch
						columns={[
							{ ...LETTER, share: 60 },
							{ ...LETTERS, share: 20, cut: true },
							{ ...SENT, share: 20, cut: true },
						]}
					/>
				),
			},
			except: `Whether to name keys, and whether rows are tall enough for a finger, are asked of the device.`,
			kept: `overlake’s own layouts use container queries, which measure the box.`,
		},
		columns: {
			why: [
				`Part of a column cannot be read, and it takes room from the ones that could be. Show as many as fit at the least width they read at, share out what is left over, and keep the rest a turn away.`,
			],
			well: {
				see: `There is room for two, so there are two. The third is one turn to the right.`,
				draw: () => (
					<ColumnSketch
						columns={[
							{ ...LETTERS, share: 50 },
							{ ...LETTER, share: 50 },
						]}
					/>
				),
			},
			badly: {
				see: `Two and a half. The half says nothing, and the other two are narrower for it.`,
				draw: () => (
					<ColumnSketch
						columns={[
							{ ...LETTERS, share: 40 },
							{ ...LETTER, share: 40 },
							{ ...SENT, share: 40, cut: true },
						]}
					/>
				),
			},
			except: `A heading may be cut by the edge, since it is only there to say that there is more.`,
			kept: `The desk does this from 41rem, where a second list column fits, and from 60rem, where a third does.`,
		},
		thumb: {
			why: [
				`Most people hold a phone in one hand and press with the thumb of it. The top half of the screen is where the thumb does not go. That half is for reading.`,
			],
			well: {
				see: `The letters are read at the top, and answered at the bottom.`,
				draw: () => (
					<PhoneSketch foot={commands()}>{phonePeople()}</PhoneSketch>
				),
			},
			badly: {
				see: `The same two buttons, at the top. It takes a second hand to press them.`,
				draw: () => (
					<PhoneSketch>
						<ButtonLine>{commands()}</ButtonLine>
						{phonePeople()}
					</PhoneSketch>
				),
			},
			except: `The content itself can be pressed wherever it is. So can a pivot’s headings, since a swipe anywhere on the page turns them too.`,
			kept: `The desk moves its bar, its filters and the palette to the bottom of a phone.`,
		},
		edge: {
			why: [
				`An edge that everything starts from holds a page together without a line being drawn. The eye goes back to the same place for each new thing, and finds it.`,
			],
			well: {
				see: `Four things, and one place to start reading each.`,
				draw: () => (
					<>
						<TextBlock variant="title-2">night mail</TextBlock>
						<TextBlock>Leaves Northfield at 23:15</TextBlock>
						<TextBlock>Platform 4</TextBlock>
						<ButtonLine>
							<PushButton>buy ticket</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `Centered. Each line starts somewhere new, and has to be found.`,
				draw: () => (
					<WrongText fault="centered">
						<TextBlock variant="title-2">night mail</TextBlock>
						<TextBlock>Leaves Northfield at 23:15</TextBlock>
						<TextBlock>Platform 4</TextBlock>
						<PushButton>buy ticket</PushButton>
					</WrongText>
				),
			},
			except: `Figures in a table line up on the right, so that tens are under tens.`,
		},
		square: {
			why: [
				`Round corners belong to something cut out and laid on something else. Nothing here is laid on anything. Straight edges meet each other and the edge of the type, and the space between them is even all the way along.`,
			],
			well: {
				see: `The gap between them is one width from top to bottom.`,
				draw: () => (
					<ButtonLine>
						<PushButton>answer</PushButton>
						<PushButton>throw out</PushButton>
					</ButtonLine>
				),
			},
			badly: {
				see: `Two pills. The words no longer line up with anything.`,
				draw: () => (
					<ButtonLine>
						<WrongButton fault="round">answer</WrongButton>
						<WrongButton fault="round">throw out</WrongButton>
					</ButtonLine>
				),
			},
			except: `The ring of an icon button, and a radio button, are whole circles, and not corners.`,
		},
		modal: {
			why: [
				`People go back to the page to answer a question about it. If the question covers the page, they have to remember what was there, or leave to look.`,
			],
			well: {
				see: `It is by the thumb, no taller than it has to be, and the three are still there to be looked at.`,
				draw: () => (
					<PhoneSketch over={question()}>{phonePeople()}</PhoneSketch>
				),
			},
			badly: {
				see: `The same question, over everything. Which three?`,
				draw: () => (
					<PhoneSketch over={question()} covers="all">
						{phonePeople()}
					</PhoneSketch>
				),
			},
			kept: `MessageBox, the pickers and the jump list all stand on the bottom edge of a phone.`,
		},
		paper: {
			why: [
				`Reports are taken into meetings, signed, and pinned to walls. Paper has no scrolling and no pressing, so whatever was a turn or a press away has to be there, or be said to be missing.`,
			],
			well: {
				see: `Every line is there, and the foot of the page says so.`,
				draw: () => (
					<PaperSketch
						lines={[
							[`Night mail`, `1,204`],
							[`Quayside line`, `986`],
							[`Harbour line`, `771`],
							[`North loop`, `640`],
							[`Market line`, `412`],
						]}
						rest="All 5 lines. Page 1 of 1."
					/>
				),
			},
			badly: {
				see: `Only what was in view. Nobody in the meeting will know that two are missing.`,
				draw: () => (
					<PaperSketch
						lines={[
							[`Night mail`, `1,204`],
							[`Quayside line`, `986`],
							[`Harbour line`, `771`],
						]}
					/>
				),
			},
			except: `A tool that is worked in all day, such as the signal box, has nothing to print.`,
		},
	},
}
