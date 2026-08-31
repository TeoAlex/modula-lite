/**
 * Bootstrap from wp_localize_script( 'modulaGalleryListing' ).
 *
 * @return {{
 *   nonce: string,
 *   listUrl: string,
 *   newGalleryUrl: string,
 * }}
 */
export function getGalleryListingConfig() {
	const raw =
		typeof window !== 'undefined' && window.modulaGalleryListing
			? window.modulaGalleryListing
			: {};
	return {
		nonce: typeof raw.nonce === 'string' ? raw.nonce : '',
		listUrl: typeof raw.listUrl === 'string' ? raw.listUrl : '',
		newGalleryUrl:
			typeof raw.newGalleryUrl === 'string' ? raw.newGalleryUrl : '',
	};
}
