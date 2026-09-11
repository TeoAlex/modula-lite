import apiFetch from '@wordpress/api-fetch';
import { useQueryClient } from '@tanstack/react-query';

export const useApiCall = () => {
	const queryClient = useQueryClient();

	const doApiCall = async (
		path,
		method,
		data = false,
		options = {}
	) => {
		try {
			const request = {
				path,
				method,
			};

			if (method && method.toUpperCase() !== 'GET' && data) {
				request.data = { ...data };
			}

			const response = await apiFetch(request);

			await queryClient.invalidateQueries({
				queryKey: ['settings-tabs-query'],
			});

			if (options.download && (!response || response.body == null)) {
				const err = new Error(
					response?.message || 'Download payload missing'
				);
				throw err;
			}

			return response;
		} catch (error) {
			console.error('Error on api call:', error);
			throw error;
		}
	};

	return doApiCall;
};
