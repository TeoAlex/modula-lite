import { useQuery } from '@tanstack/react-query';
import { fetchWpPostSearch } from '../api/wpRestSearchApi';

const MIN_SEARCH_LEN = 3;

/**
 * @param {string}                search    Trimmed is recommended upstream; empty disables.
 * @param {{ enabled?: boolean }} [options]
 */
export function useWpPostSearchQuery(search, options = {}) {
	const { enabled = true } = options;
	const q = typeof search === 'string' ? search.trim() : '';
	return useQuery({
		queryKey: ['wp', 'v2', 'search', 'post', q],
		enabled: enabled && q.length >= MIN_SEARCH_LEN,
		staleTime: 30_000,
		gcTime: 5 * 60 * 1000,
		refetchOnWindowFocus: false,
		queryFn: () => fetchWpPostSearch(q),
	});
}
