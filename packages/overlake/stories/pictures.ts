/**
 * Pictures for the stories: one stretch of country at dawn, at dusk and on a
 * winter night. Nobody took them. `pictures/render.html` draws the land from
 * noise, the way `ContourBackdrop` does, and then the light on it. They ship
 * with the stories and not with the library.
 */
export const DAWN = new URL(`./pictures/dawn.webp`, import.meta.url).href
export const DUSK = new URL(`./pictures/dusk.webp`, import.meta.url).href
export const NIGHT = new URL(`./pictures/night.webp`, import.meta.url).href
