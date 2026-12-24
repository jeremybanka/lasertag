/** What the book holds to, before any rule. */
export type Principle = { says: string; means: string; from: string }

/** One rule, in a sentence. Its reason and its plates are with its chapter. */
export type Rule = {
	/** What a link to it ends in. It stays when the numbers move. */
	id: string
	says: string
	/** Where overlake does not keep it yet. */
	gap?: string
	/** What nobody has decided, where the rule is only proposed. */
	open?: string
}

export type Chapter = {
	id: string
	title: string
	about: string
	rules: readonly Rule[]
}

export const PRINCIPLES: readonly Principle[] = [
	{
		says: `The content is the screen.`,
		means: `What a person came for fills the page. We put no bars, cards or frames around it.`,
		from: `Metro`,
	},
	{
		says: `Whatever can be done can be found by looking.`,
		means: `A key, a swipe or a hold is a quicker way to something that is also on the screen, or one press away by name.`,
		from: `Apple`,
	},
	{
		says: `The person starts it.`,
		means: `Nothing turns, arrives or closes under someone who is reading it.`,
		from: `Apple`,
	},
	{
		says: `Every press is answered.`,
		means: `At once by the thing that was pressed, and then in words by what came of it.`,
		from: `both`,
	},
	{
		says: `Everything can be undone.`,
		means: `So we do not ask whether someone is sure, and people are free to try things.`,
		from: `Apple`,
	},
	{
		says: `One thing means one thing.`,
		means: `A key, a color or a movement that means something here means the same everywhere else.`,
		from: `both`,
	},
	{
		says: `It is a screen, and does not pretend otherwise.`,
		means: `No leather, no paper, no shadows. The sky is light on the page and not a picture of a sky.`,
		from: `Metro`,
	},
	{
		says: `The person has a body.`,
		means: `They have a thumb that reaches so far, a size of type they read best, and a room that is dark at night.`,
		from: `ours`,
	},
]

/** The chapters and their rules, word for word, so that none is without its text. */
const OUTLINE = [
	{
		id: `light`,
		title: `light`,
		about: `The sky, the accent and every other color.`,
		rules: [
			{
				id: `sky`,
				says: `The sky lights the page. It is never a picture on it.`,
			},
			{
				id: `accent`,
				says: `The accent marks what is live or chosen, and nothing else.`,
			},
			{ id: `red`, says: `Red means danger.` },
			{
				id: `yellow`,
				says: `A pest is yellow, but yellow is not always a pest.`,
			},
			{
				id: `tint`,
				says: `A danger or a pest tints the thing that has it.`,
			},
			{
				id: `night`,
				says: `At night there is no blue, not even in the white.`,
			},
			{ id: `white`, says: `No page is white.` },
			{
				id: `alone`,
				says: `Color never says something by itself.`,
			},
			{
				id: `contrast`,
				says: `Body text reads at 7 to 1, and every other text at 4.5 to 1.`,
			},
			{
				id: `photographs`,
				says: `A photograph is in the same light as the page around it.`,
			},
			{
				id: `choice`,
				says: `The accent is the person’s to choose, and so is having none.`,
				gap: `Nothing is offered to choose the sky, the grain or moving tiles with.`,
			},
		],
	},
	{
		id: `type`,
		title: `type`,
		about: `Sizes, weights, and what they are for.`,
		rules: [
			{
				id: `hierarchy`,
				says: `What matters more is bigger. Lines and boxes do not say it.`,
			},
			{ id: `weight`, says: `A size and its weight are set together.` },
			{ id: `spacing`, says: `The space between letters is the typeface’s.` },
			{ id: `reader`, says: `Text is the size the reader has set.` },
			{
				id: `cut`,
				says: `A heading cut off by the edge says that there is more that way.`,
			},
		],
	},
	{
		id: `room`,
		title: `room`,
		about: `How a page is laid out, from a phone to a wall.`,
		rules: [
			{ id: `box`, says: `A layout measures its own box, not the window.` },
			{
				id: `columns`,
				says: `Columns are shown whole, as many as there is room for.`,
			},
			{
				id: `thumb`,
				says: `On a phone, what can be pressed is in reach of a thumb.`,
			},
			{ id: `edge`, says: `Everything lines up on the left edge.` },
			{ id: `square`, says: `Corners are square.` },
			{
				id: `modal`,
				says: `What opens over the page leaves in view what it is about.`,
			},
			{
				id: `paper`,
				says: `A report can be printed.`,
				gap: `There are no print styles.`,
			},
		],
	},
	{
		id: `motion`,
		title: `motion`,
		about: `What moves, which way, and for how long.`,
		rules: [
			{
				id: `where`,
				says: `Motion says where you went: deeper is a turnstile, sideways a pivot.`,
			},
			{
				id: `pace`,
				says: `Things arrive in 350 milliseconds and leave in 250.`,
			},
			{
				id: `first`,
				says: `What is leaving has gone before what is next arrives.`,
			},
			{ id: `press`, says: `What is pressed gives way at once.` },
			{
				id: `still`,
				says: `Nothing moves by itself while someone is on it.`,
				gap: `Live tiles turn and toasts leave under the pointer.`,
			},
			{
				id: `less`,
				says: `Someone who asks for less motion gets the same page, without the movement.`,
				gap: `Live tiles stop sliding, but still change.`,
			},
		],
	},
	{
		id: `controls`,
		title: `controls`,
		about: `Which to use, and how each behaves.`,
		rules: [
			{
				id: `pressable`,
				says: `What can be pressed looks it, and what cannot does not.`,
			},
			{
				id: `hover`,
				says: `Nothing waits for a pointer to rest on it.`,
			},
			{
				id: `sky-hover`,
				says: `Under a pointer a control opens onto the sky. It does not go grey.`,
				gap: `Icon buttons, rows, stars, text boxes and the fields that open a picker do nothing under a pointer.`,
			},
			{
				id: `size`,
				says: `Whatever a finger presses is as tall as a finger needs.`,
				gap: `Buttons, text boxes and the fields that open a picker are 48 tall, and not 72. Rows on the desk are from 48 to 58 where there is a finger.`,
			},
			{
				id: `count`,
				says: `How many choices there are decides the control.`,
			},
			{
				id: `wrong`,
				says: `A wrong value is stopped or explained. It is never quietly changed.`,
				gap: `A date or a number typed past its limits is still moved inside them without a word.`,
			},
			{
				id: `hand`,
				says: `If a thing could be moved by hand, it can be.`,
				gap: `Cards on Dispatch’s board, and tiles on Start, cannot.`,
			},
		],
	},
	{
		id: `words`,
		title: `words`,
		about: `What is written on what can be pressed, and what is said back.`,
		rules: [
			{ id: `two-words`, says: `A command has two words at most.` },
			{ id: `content`, says: `Content has as many words as it needs.` },
			{ id: `opens`, says: `Pressing content opens it, and never changes it.` },
			{
				id: `names`,
				says: `A command says what it will do.`,
			},
			{
				id: `sure`,
				says: `Ask only where there is no undo, and ask one thing.`,
			},
			{
				id: `working`,
				says: `What is under way says what it is doing. What stopped says how.`,
			},
			{
				id: `why-not`,
				says: `What cannot be done says why.`,
				gap: `The palette says it. The bar only leaves the command out.`,
			},
			{
				id: `case`,
				says: `Our words are lowercase, and other people’s are left as they wrote them.`,
			},
		],
	},
	{
		id: `keys`,
		title: `keys`,
		about: `A keyboard’s part in it, and where it has none.`,
		rules: [
			{ id: `same`, says: `Some keys mean one thing in every application.` },
			{
				id: `back`,
				says: `Undo, back and no are three things.`,
			},
			{
				id: `deeper`,
				says: `Deeper is a step to come back from. Sideways is not.`,
				gap: `Nothing has an address yet. On a phone with a record open, the phone’s own back leaves the application.`,
			},
			{
				id: `button`,
				says: `Whatever has a key has a button and a name as well.`,
			},
			{ id: `figures`, says: `The figures, 1 to 0, belong to the person.` },
			{ id: `phone`, says: `No key is named where there is no keyboard.` },
			{
				id: `typing`,
				says: `While someone is typing, a letter is only a letter.`,
			},
		],
	},
	{
		id: `records`,
		title: `records`,
		about: `Lists of things, and what is done to them.`,
		rules: [
			{
				id: `acted`,
				says: `A command is done to what is picked, or else what is open, or else where the cursor is.`,
			},
			{ id: `rows`, says: `Rows do not move to make room for anything.` },
			{
				id: `said`,
				says: `The page says what was done, beside the way to undo it.`,
				gap: `A phone’s bar has no room for it yet.`,
			},
			{ id: `undo`, says: `Whatever a person changes, they can undo.` },
			{
				id: `drafts`,
				says: `Leaving is not throwing away: what is half written is kept.`,
				gap: `It is kept while the page is open, and not between visits.`,
			},
		],
	},
	{
		id: `news`,
		title: `news`,
		about: `What arrives while someone is reading.`,
		rules: [
			{
				id: `structure`,
				says: `The page is whole from the start. What is real takes the place of what is faint.`,
			},
			{
				id: `empty`,
				says: `A place that is really empty says why.`,
				gap: `A list of records cannot say that it is still asking. It says that there are none.`,
			},
			{
				id: `arrives`,
				says: `Nothing on the page moves because something else arrived.`,
			},
			{
				id: `waiting`,
				says: `What is waiting is counted, and the person turns to it.`,
			},
			{ id: `whole`, says: `Pages turn whole.` },
			{ id: `quiet`, says: `What went wrong is listed apart, and is quiet.` },
			{
				id: `unsaved`,
				says: `A change that could not be saved says so, and is not lost.`,
				gap: `No template shows one.`,
			},
		],
	},
	{
		id: `sigils`,
		title: `sigils`,
		about: `The squares that stand for people and documents.`,
		rules: [
			{
				id: `same`,
				says: `One name has one sigil, at every size and in every place.`,
			},
			{ id: `who`, says: `It is for people and documents.` },
			{ id: `icon`, says: `It is never an icon.` },
			{
				id: `alone`,
				says: `It may stand alone only where its name is one press away.`,
			},
			{ id: `column`, says: `Down a list, sigils stand in one column.` },
			{
				id: `glass`,
				says: `On a skylight it is small, and in a corner.`,
			},
			{
				id: `photograph`,
				says: `A photograph takes its place.`,
			},
			{
				id: `alias`,
				says: `A sigil is drawn from a name, or from an alias.`,
			},
			{
				id: `renamed`,
				says: `When a name changes, the old one stays as the alias.`,
				gap: `No template can change a person’s name yet.`,
			},
			{
				id: `waiting`,
				says: `It moves only on its way in, or into another.`,
			},
		],
	},
	{
		id: `skylights`,
		title: `skylights`,
		about: `The openings in a page that the sky is seen through.`,
		rules: [
			{
				id: `forward`,
				says: `What stands in front of the page is a skylight.`,
			},
			{ id: `page`, says: `The page itself is not one.` },
			{ id: `one`, says: `A page has one skylight of its own, or none.` },
			{
				id: `room`,
				says: `It has room to spare, or it is not there.`,
				open: `Nobody had said which screens should have none. No template has one.`,
			},
			{
				id: `edges`,
				says: `It touches no edge of the screen, or one, or two that face each other.`,
			},
			{ id: `plain`, says: `It is one plain shape.` },
			{ id: `bar`, says: `It does not run into a bar.` },
			{
				id: `words`,
				says: `Words are kept off the open sky.`,
			},
			{ id: `sky`, says: `Every skylight looks onto the same sky.` },
			{ id: `clear`, says: `Nothing hangs in the sky.` },
		],
	},
	{
		id: `tiles`,
		title: `tiles`,
		about: `The square doors of a start screen.`,
		rules: [
			{ id: `door`, says: `A tile is a door, so it opens something.` },
			{ id: `glass`, says: `It is a skylight, and never takes the accent.` },
			{ id: `sizes`, says: `It is one square, or two side by side.` },
			{
				id: `wide`,
				says: `A wide one is for what needs the width, not for what matters most.`,
				open: `The two sizes are settled. What the wide one is for is not.`,
			},
			{
				id: `one`,
				says: `It has its name and one thing on it.`,
				open: `Every tile we have is made this way. Nobody had said that all must be.`,
			},
			{ id: `name`, says: `Its name is in the lower left corner.` },
			{
				id: `person`,
				says: `A person is their picture, edge to edge, or else their sigil.`,
			},
			{
				id: `count`,
				says: `A count is round, in the upper right, and moves nothing.`,
			},
			{
				id: `live`,
				says: `Tiles turn one at a time, and only to say something new.`,
			},
			{
				id: `few`,
				says: `Tiles are for a few places. A list is for many things.`,
				open: `Nobody had said when a row is better.`,
				gap: `Nobody can move a tile, or choose which there are.`,
			},
		],
	},
] as const satisfies readonly Chapter[]

export type Outlined = (typeof OUTLINE)[number]

export const CHAPTERS: readonly Chapter[] = OUTLINE
