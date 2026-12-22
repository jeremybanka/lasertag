import { floatingCapability } from "@atom.io/spa/floating"

/**
 * What lets a part of the desk hang from another with `floating:`. Those that
 * do bring it with them (`CapabilityBoundary`), so an application has nothing
 * to register. One that has registered its own is given its own.
 */
export const FLOATING = [floatingCapability()]
