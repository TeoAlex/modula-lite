/**
 * Folders entitlement (collections, folder colors, duplicate folder tree, discovery).
 *
 * Palette hex values match Folders\Folder_Color::palette().
 */

export const FOLDER_COLOR_PALETTE = [
	'#d63638',
	'#e26f56',
	'#dba617',
	'#00a32a',
	'#2271b1',
	'#3858e9',
	'#9b51e0',
	'#787c82',
];

/**
 * Host Folders entitlement from boot data.
 *
 * @param {unknown} folders Boot folders flag.
 * @return {boolean} Whether paid organizer features are unlocked.
 */
export function isFoldersEnabled(folders) {
	return folders === true || folders === 1 || folders === '1';
}

/**
 * Locked upsell when Folders entitlement is off.
 *
 * @param {{ folders?: unknown, upsellUrl?: unknown }} [args] Boot data.
 * @return {{ locked: boolean, href: string }} Upsell state.
 */
export function foldersUpsell({ folders, upsellUrl } = {}) {
	if (isFoldersEnabled(folders)) {
		return { locked: false, href: '' };
	}
	return {
		locked: true,
		href: typeof upsellUrl === 'string' ? upsellUrl : '',
	};
}

/**
 * @param {number} folderId Media folder id.
 * @param {string} color    Palette colour, or empty to clear.
 * @return {{ path: string, method: string, data: { color: string } }} apiFetch request.
 */
export function setFolderColorRequest(folderId, color) {
	return {
		path: `/wpchill-folders/v1/folders/${folderId}/color`,
		method: 'POST',
		data: { color },
	};
}

/**
 * @param {number} folderId Root media folder id.
 * @return {{ path: string, method: string }} apiFetch request.
 */
export function duplicateFolderTreeRequest(folderId) {
	return {
		path: `/wpchill-folders/v1/folders/${folderId}/duplicate`,
		method: 'POST',
	};
}
