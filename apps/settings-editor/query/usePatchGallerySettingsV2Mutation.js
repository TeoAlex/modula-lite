import { useMutation, useQueryClient } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';

/**
 * PATCH grouped settings; replaces query cache with sanitized response.
 *
 * @param {number} galleryId Post ID.
 */
export function usePatchGallerySettingsV2Mutation(galleryId) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (body) =>
			apiFetch({
				path: `modula/v2/gallery/${galleryId}/settings`,
				method: 'PATCH',
				data: body,
			}),
		onSuccess: (data) => {
			queryClient.setQueryData(
				['modula', 'gallery-settings-v2', galleryId],
				data
			);
		},
	});
}
