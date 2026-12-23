// cspell:ignore Northfield
import type { ChapterText } from "./chapters.ts"
import { ListRow } from "../src/ListRow.tsx"
import { PageHeader } from "../src/PageHeader.tsx"
import { ProgressBar } from "../src/ProgressBar.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { ButtonLine } from "./ButtonLine.tsx"

const seal = (name: string) => (
	<SigilMark name={name} look="ink" width="3rem" strength={0.65} />
)

export const WORDS: ChapterText<`words`> = {
	opening: [
		`Anything on the page that can be pressed is one of two things. Content shows something: a letter, a train, a date. A command does something: send, undo, throw out.`,
		`To tell which it is, ask whether it would still be worth reading if it could not be pressed. A letter would be. “Send” would not.`,
		`Most of this chapter follows from that question.`,
	],
	rules: {
		"two-words": {
			why: [
				`A command is read at a glance, usually by someone who already knows what they want. One word is enough if the page around it has said what it acts on. If two will not do, the page has not said enough, and a longer button hides that.`,
			],
			well: {
				see: `The letter says what it is. The commands under it only have to say what they do.`,
				draw: () => (
					<>
						<ListRow
							primary="Ana Ferreira"
							secondary="Winter timetable: the last changes"
							leading={seal(`Ana Ferreira`)}
						/>
						<ButtonLine>
							<PushButton variant="accent">answer</PushButton>
							<PushButton>throw out</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `The same two commands, each explaining itself. Both have to be read to the end to tell them apart.`,
				draw: () => (
					<>
						<ListRow
							primary="Ana Ferreira"
							secondary="Winter timetable: the last changes"
							leading={seal(`Ana Ferreira`)}
						/>
						<ButtonLine>
							<PushButton variant="accent">
								write an answer to Ana Ferreira
							</PushButton>
							<PushButton>throw this letter out</PushButton>
						</ButtonLine>
					</>
				),
			},
			except: `The items of a menu have room for more: up to about twenty characters.`,
			kept: `On the desk, an application with a longer label does not start. In Storybook, a test counts the words on every button.`,
		},
		content: {
			why: [
				`Content is what the person came for. Cutting it to fit a button, or putting it behind one, makes them press to find out whether they wanted to press.`,
			],
			well: {
				see: `The row is the train. Someone who only wanted to know when it leaves is finished.`,
				draw: () => (
					<>
						<ListRow
							primary="Night mail"
							secondary="Northfield, 23:15, platform 4, on time"
						/>
						<ListRow
							primary="Harbour line"
							secondary="Quayside, 23:40, platform 1, late"
						/>
					</>
				),
			},
			badly: {
				see: `Two buttons that look alike and say nothing. Each has to be opened to be told from the other.`,
				draw: () => (
					<>
						<TextBlock>Night mail</TextBlock>
						<ButtonLine>
							<PushButton>view details</PushButton>
						</ButtonLine>
						<TextBlock>Harbour line</TextBlock>
						<ButtonLine>
							<PushButton>view details</PushButton>
						</ButtonLine>
					</>
				),
			},
			kept: `Rows, tiles and fields carry data-content, which tells the test that counts words to leave them alone.`,
		},
		opens: {
			why: [
				`People press things to see what they are. If pressing a letter could throw it out, nobody would dare to look. So a press on content opens it, picks it or unfolds it, and whatever changes it is a command beside it.`,
			],
			well: {
				see: `Press the letter and it opens. To throw it out there is a command, which says so.`,
				draw: () => (
					<>
						<ListRow
							primary="Lift at Northfield"
							secondary="Out again since this morning"
							leading={seal(`Kofi Mensah`)}
						/>
						<ButtonLine>
							<PushButton>throw out</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `It looks like every other letter, and pressing it is the end of it.`,
				draw: () => (
					<ListRow
						primary="Lift at Northfield"
						secondary="Press to throw out"
						leading={seal(`Kofi Mensah`)}
					/>
				),
			},
		},
		names: {
			why: [
				`Someone who reads only the buttons should still know what each will do. “Yes” and “OK” mean nothing without the question over them, and people skip the question.`,
				`A verb is best. Use the plain one that people say: throw out, not discard; put back, not restore to original.`,
			],
			well: {
				see: `Read only the buttons, and the choice is still clear.`,
				draw: () => (
					<>
						<TextBlock variant="title-2">Leave without sending?</TextBlock>
						<TextBlock>
							The answer has been written, and nobody has it yet.
						</TextBlock>
						<ButtonLine>
							<PushButton variant="accent">send</PushButton>
							<PushButton>leave</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `Does “OK” leave, or send? Does “cancel” cancel the leaving, or the answer?`,
				draw: () => (
					<>
						<TextBlock variant="title-2">Are you sure?</TextBlock>
						<TextBlock>The answer has not been sent.</TextBlock>
						<ButtonLine>
							<PushButton variant="accent">OK</PushButton>
							<PushButton>cancel</PushButton>
						</ButtonLine>
					</>
				),
			},
		},
		sure: {
			why: [
				`A question that comes up every time is answered without being read, so on the day it matters it does not help. Do what was asked, say what was done, and put undo beside it.`,
				`Keep the question for what really cannot be undone, such as a payment or a letter that has left. Then ask one thing, with the answers named as commands are.`,
			],
			well: {
				see: `It is done, and it can be undone. A slip costs one press, and nobody else is slowed down.`,
				draw: () => (
					<>
						<TextBlock variant="title-3">
							Lift at Northfield: thrown out
						</TextBlock>
						<ButtonLine>
							<PushButton>undo</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `Everyone is stopped, every time, for the few who slipped. They will press “yes” as well.`,
				draw: () => (
					<>
						<TextBlock variant="title-2">Throw out this letter?</TextBlock>
						<TextBlock>
							You can still find it later, among the letters you threw out.
						</TextBlock>
						<ButtonLine>
							<PushButton>yes</PushButton>
							<PushButton>no</PushButton>
						</ButtonLine>
					</>
				),
			},
			kept: `deedLog gives an application on the desk its undo, and says what was done on the bar.`,
		},
		working: {
			why: [
				`Someone who is waiting has two questions: is it still going, and what is it doing? A verb in -ing answers both: downloading, sending, connecting. When it stops, the word changes, so that a bar standing still is not taken for a slow one.`,
				`Use the plainest words there are. If the five dots say enough by themselves, there is no need for any.`,
			],
			well: {
				see: `One is under way and one has stopped. The words say which, and what each was doing.`,
				draw: () => (
					<>
						<ProgressBar label="Downloading Night Bus" value={62} captioned />
						<ProgressBar
							label="Sending to Ana Ferreira"
							value={17}
							captioned
							stopped="failed"
						/>
					</>
				),
			},
			badly: {
				see: `“One moment” does not say what is happening. “Error” does not say whose, or what became of the letter.`,
				draw: () => (
					<>
						<ProgressBar label="One moment" captioned />
						<ProgressBar label="Error" value={17} captioned />
					</>
				),
			},
			kept: `ProgressBar and StatusBar show the words beside the bar. Writing them is up to you.`,
		},
		"why-not": {
			why: [
				`A command that is off is a small puzzle: is it broken, or is it me? Usually the answer is a few words long, and the application knows it already.`,
			],
			well: {
				see: `It is off, and the reason is beside it.`,
				draw: () => (
					<ButtonLine>
						<PushButton disabled>undo</PushButton>
						<TextBlock variant="subtle">nothing has been done</TextBlock>
					</ButtonLine>
				),
			},
			badly: {
				see: `It is off. People will press it again, harder.`,
				draw: () => (
					<ButtonLine>
						<PushButton disabled>undo</PushButton>
					</ButtonLine>
				),
			},
			kept: `On the desk, a command is turned off by giving the reason, so none is off without one. The palette shows it.`,
		},
		case: {
			why: [
				`Titles, headings and commands are lowercase, so they stay quiet beside the content. Names, subjects and messages belong to whoever wrote them. Capitals then tell the two apart: they are nearly always somebody’s own words.`,
			],
			well: {
				see: `Everything of ours is lowercase, but for the application’s name, which is in capitals. Ana Ferreira is not ours.`,
				draw: () => (
					<>
						<PageHeader application="Post room" title="important" />
						<ListRow
							primary="Ana Ferreira"
							secondary="Winter timetable: the last changes"
						/>
						<ButtonLine>
							<PushButton>read all</PushButton>
						</ButtonLine>
					</>
				),
			},
			badly: {
				see: `Every line raises its voice. The name is now one capital among many.`,
				draw: () => (
					<>
						<TextBlock variant="title-1">Important</TextBlock>
						<ListRow
							primary="ANA FERREIRA"
							secondary="winter timetable: the last changes"
						/>
						<ButtonLine>
							<PushButton>Mark All As Read</PushButton>
						</ButtonLine>
					</>
				),
			},
			except: `A whole sentence begins with a capital, as in this one. So does a question in a message box.`,
		},
	},
}
