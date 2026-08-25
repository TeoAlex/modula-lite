/**
 * Update album post via WP REST (`modula-album` CPT, `show_in_rest`).
 */
import apiFetch from '@wordpress/api-fetch';

/**
 * @param {number} albumId
 * @param {{ title?: string, status?: string }} patch
 * @return {Promise<Record<string, unknown>>}
 */
export function patchModulaAlbumPost(albumId, patch) {
	if (!albumId) {
		return Promise.reject(new Error('Missing album id'));
	}
	const data = {};
	if (typeof patch.title === 'string') {
		data.title = patch.title;
	}
	if (typeof patch.status === 'string') {
		data.status = patch.status;
	}
	if (Object.keys(data).length === 0) {
		return Promise.reject(new Error('Nothing to patch'));
	}
	return apiFetch({
		path: `/wp/v2/modula-album/${albumId}`,
		method: 'PUT',
		data,
	});
}
