import { TextBlock } from "../src/TextBlock.tsx"
import { BarSketch } from "./BarSketch.tsx"
import type { ChapterText } from "./chapters.ts"
import { DraftPlate } from "./DraftPlate.tsx"
import type { SketchedRow } from "./RowSketch.tsx"
import { RowSketch } from "./RowSketch.tsx"
import { UndoPlate } from "./UndoPlate.tsx"

const PICKED: SketchedRow[] = [
	{ text: `Ana Ferreira`, tail: `picked`, picked: true },
	{ text: `Kofi Mensah`, tail: `picked`, picked: true },
	{ text: `Lin Wei` },
	{ text: `Lars Holm`, cursor: true },
]

const hinted = (pushes: boolean): SketchedRow[] => [
	{ text: `Ana Ferreira` },
	{
		text: `Kofi Mensah`,
		cursor: true,
		hint: { text: `x throw out, v pick`, pushes },
	},
	{ text: `Lin Wei` },
	{ text: `Lars Holm` },
]

export const RECORDS: ChapterText<`records`> = {
	opening: [
		`Most work on a computer is a list of something: letters, orders, trains. People go down it, and do something to each.`,
		`They do it hundreds of times, so the list has to be steady under them, and forgiving.`,
	],
	rules: {
		acted: {
			why: [
				`There is always one answer to “what will this be done to?”, and it is the last thing the person said. Picking several says it plainly. Opening one says it too. If they have done neither, it is wherever they are.`,
			],
			well: {
				see: `Two are picked, and the bar says that they are what x will throw out. Where the cursor is does not matter.`,
				draw: () => (
					<>
						<RowSketch rows={PICKED} />
						<BarSketch
							name="letters"
							said="2 picked"
							keys={[[`x`, `throw out`]]}
						/>
					</>
				),
			},
			badly: {
				see: `Two are picked, and x would throw out Lars Holm.`,
				draw: () => (
					<>
						<RowSketch rows={PICKED} />
						<BarSketch
							name="letters"
							said="Lars Holm"
							keys={[[`x`, `throw out`]]}
						/>
					</>
				),
			},
			kept: `recordList gives every command the same answer.`,
		},
		rows: {
			why: [
				`Someone going down a list is looking one row ahead of where they are. If a hint, a note or a menu pushes the rows apart, the one they were reading is somewhere else, and the one under the pointer is not the one they aimed at.`,
			],
			well: {
				see: `The keys lie over the row below for a moment. Every row is where it was.`,
				draw: () => <RowSketch rows={hinted(false)} />,
			},
			badly: {
				see: `The keys made room for themselves. Two people have moved down by a row.`,
				draw: () => <RowSketch rows={hinted(true)} />,
			},
			except: `A list that opens in a form pushes down what is under it, since the person asked for it and is looking at it.`,
		},
		said: {
			why: [
				`On a list where rows come and go, it is easy to miss that one has gone, and easier to miss which. The page says what it did in a few words, always in the same place, with the way back next to them.`,
			],
			well: {
				see: `Who it was, what was done, and how to take it back.`,
				draw: () => (
					<BarSketch
						name="letters"
						said="3 letters"
						done="Ana Ferreira, thrown out"
						keys={[[`z`, `undo`]]}
					/>
				),
			},
			badly: {
				see: `There were four a moment ago. Was that the right one?`,
				draw: () => (
					<BarSketch name="letters" said="3 letters" keys={[[`z`, `undo`]]} />
				),
			},
			kept: `Give an application’s deedLog to DeskFrame, and it says each one, on the bar and to a screen reader.`,
		},
		undo: {
			why: [
				`If a mistake costs one key, people work fast and try things. If it costs an afternoon, they work slowly, and ask before every step, or are asked.`,
			],
			well: {
				see: `Throw it out, and then take that back.`,
				draw: () => <UndoPlate forgives />,
			},
			badly: {
				see: `Throw it out. That is all there is. To read it again you will have to open this chapter again.`,
				draw: () => <UndoPlate forgives={false} />,
			},
			except: `What has left cannot be taken back, such as a letter that somebody has read. Ask first, as the chapter on words says. What the application did by itself is not the person’s to undo.`,
			kept: `deedLog keeps the last fifty for the whole application, and one key takes them back in turn.`,
		},
		drafts: {
			why: [
				`People leave in the middle of a sentence to look something up. That is usually so that they can finish it. An application that has thrown the sentence away by then has thrown away the only thing on the page that could not be fetched again.`,
			],
			well: {
				see: `Write something, leave, and come back.`,
				draw: () => <DraftPlate keeps />,
			},
			badly: {
				see: `Do the same here.`,
				draw: () => <DraftPlate keeps={false} />,
			},
			except: `A draft ends when it is sent, or when somebody puts it back by name. Undo brings back even that.`,
		},
	},
}
