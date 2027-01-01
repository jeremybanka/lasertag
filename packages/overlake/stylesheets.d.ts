// Global stylesheets imported for their side effects.
declare module "*/globals.css" {}
declare module "*/components.css" {}
declare module "*/stage.css" {}

// A picture, as its address.
declare module "*.webp" {
	const address: string
	export default address
}

// A page kept whole, as text.
declare module "*.html?raw" {
	const page: string
	export default page
}
