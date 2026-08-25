import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';
import { normalizeAlbumPostId } from './useAlbumSettingsV2Query';
import { stripRestPostMeta } from '../utils/applyRestPostStatus';

/**
 * PATCH grouped album settings; replaces query cache with sanitized response.
 *
 * @param {number} albumId Post ID.
 */
export function usePatchAlbumSettingsV2Mutation(albumId) {
	const queryClient = useQueryClient();
	const id = normalizeAlbumPostId(albumId);
	return useMutation({
		mutationFn: async (body) =>
			apiFetch({
				path: `modula/v2/album/${id}/settings`,
				method: 'PATCH',
				data: body,
			}),
		onSuccess: (data) => {
			const grouped = stripRestPostMeta(data);
			queryClient.setQueryData(
				['modula', 'album-settings-v2', id],
				grouped
			);
		},
	});
}
