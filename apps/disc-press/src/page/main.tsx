import "overlake/globals.css"
import "./disc-icons.ts"

import { render } from "@atom.io/spa"
import { followTheSky } from "overlake"

import { DiscPress } from "./DiscPress.tsx"

// By the clock alone: nobody is asked where they are.
followTheSky()
render(DiscPress, document.body)
