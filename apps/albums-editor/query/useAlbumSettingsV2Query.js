import { useQuery } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';

/**
 * @param {unknown} albumId
 * @return {number}
 */
export function normalizeAlbumPostId(albumId) {
	const id = Number(albumId);
	return Number.isFinite(id) && id > 0 ? Math.floor(id) : 0;
}

/**
 * GET modula/v2/album/{id}/settings — full grouped v2 payload.
 *
 * @param {number} albumId Album post ID.
 */
export function useAlbumSettingsV2Query(albumId) {
	const id = normalizeAlbumPostId(albumId);
	return useQuery({
		queryKey: ['modula', 'album-settings-v2', id],
		enabled: Boolean(id),
		queryFn: async () =>
			apiFetch({
				path: `modula/v2/album/${id}/settings`,
			}),
	});
}
