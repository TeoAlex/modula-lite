import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';
import {
	getGalleryBootstrapQueryKey,
	normalizeGalleryPostId,
} from './useGalleryBootstrapQuery';

/**
 * PATCH grouped settings; replaces query cache with sanitized response.
 *
 * @param {number} galleryId Post ID.
 */
export function usePatchGallerySettingsV2Mutation(galleryId) {
	const queryClient = useQueryClient();
	const id = normalizeGalleryPostId(galleryId);
	return useMutation({
		mutationFn: async (body) =>
			apiFetch({
				path: `modula/v2/gallery/${id}/settings`,
				method: 'PATCH',
				data: body,
			}),
		onSuccess: (data) => {
			queryClient.setQueryData(
				['modula', 'gallery-settings-v2', id],
				data
			);
			queryClient.invalidateQueries({
				queryKey: getGalleryBootstrapQueryKey(id),
			});
		},
	});
}
