/**
 * Whether to show the Beta editor choice modal when opening a classic gallery or album.
 *
 * @param {import('./listingRowToFields').ListingRow} item
 * @return {boolean}
 */
export function shouldShowBetaEditorPrompt(item) {
	if (!item || ('gallery' !== item.type && 'album' !== item.type)) {
		return false;
	}
	if (item.isBeta) {
		return false;
	}
	if (item.classicEditorPreferred) {
		return false;
	}
	if ('trash' === item.status) {
		return false;
	}
	return Boolean(item.editUrl);
}
