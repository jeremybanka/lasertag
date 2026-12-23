/** What a person chose, kept between visits, or for this one if it cannot be. */
export const forgivingStorage = {
	getItem: (key) => {
		try {
			return localStorage.getItem(key)
		} catch {
			return null
		}
	},
	setItem: (key, value) => {
		try {
			localStorage.setItem(key, value)
		} catch {}
	},
	removeItem: (key) => {
		try {
			localStorage.removeItem(key)
		} catch {}
	},
} satisfies Partial<Storage> as Storage
