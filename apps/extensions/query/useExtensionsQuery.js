import { useQuery } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';

/**
 * The extension catalog grouped by plan, each extension with its state on
 * this site (`PlanGroup[]`, see model/extensionsPageModel.js).
 */
export const useExtensionsQuery = () =>
	useQuery({
		queryKey: ['extensions'],
		retry: 1,
		queryFn: () =>
			apiFetch({
				path: '/modula-best-grid-gallery/v1/extensions',
				method: 'GET',
			}),
	});
