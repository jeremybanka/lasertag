/**
 * Pictures for the stories: one stretch of country at dawn, at dusk and on a
 * winter night. Nobody took them. `pictures/render.html` draws the land from
 * noise, the way `ContourBackdrop` does, and then the light on it. They ship
 * with the stories and not with the library.
 */
export const DAWN = new URL(`./pictures/dawn.webp`, import.meta.url).href
export const DUSK = new URL(`./pictures/dusk.webp`, import.meta.url).href
export const NIGHT = new URL(`./pictures/night.webp`, import.meta.url).href

// cspell:ignore thispersondoesnotexist
/**
 * Faces for the stories, from thispersondoesnotexist.com: each was generated,
 * and is nobody. The people without one here have no picture, and show the
 * sign for their name.
 */
export const FACES: Record<string, string> = {
	"Ana Ferreira": new URL(`./pictures/faces/ana.webp`, import.meta.url).href,
	"Arjun Rao": new URL(`./pictures/faces/arjun.webp`, import.meta.url).href,
	"Kirra Jones": new URL(`./pictures/faces/kirra.webp`, import.meta.url).href,
	"Lars Holm": new URL(`./pictures/faces/lars.webp`, import.meta.url).href,
	"Lin Wei": new URL(`./pictures/faces/lin.webp`, import.meta.url).href,
	"Lucía Ortiz": new URL(`./pictures/faces/lucia.webp`, import.meta.url).href,
}
