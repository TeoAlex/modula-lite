/**
 * Bootstrap from wp_localize_script( 'modulaGalleryListing' ).
 *
 * @return {{
 *   nonce: string,
 *   listUrl: string,
 *   logoUrl: string,
 *   newGalleryUrl: string,
 *   hasAlbums: boolean,
 *   canCreateAlbum: boolean,
 *   newAlbumUrl: string,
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
		logoUrl: typeof raw.logoUrl === 'string' ? raw.logoUrl : '',
		newGalleryUrl:
			typeof raw.newGalleryUrl === 'string' ? raw.newGalleryUrl : '',
		hasAlbums: Boolean(raw.hasAlbums),
		canCreateAlbum: Boolean(raw.canCreateAlbum),
		newAlbumUrl: typeof raw.newAlbumUrl === 'string' ? raw.newAlbumUrl : '',
	};
}
