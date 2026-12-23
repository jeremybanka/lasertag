import "../src/globals.css"

import { render } from "@atom.io/spa"

import { followTheSky } from "../src/follow-the-sky.ts"
import { BookPages } from "./BookPages.tsx"

// Without asking where anyone is: the hour and the scheme are enough to read by.
followTheSky()
render(BookPages, document.body)
