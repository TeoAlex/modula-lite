import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiFetch from '@wordpress/api-fetch';

const BASE = '/modula/v2/mcp-connections';
const STATUS_KEY = ['mcp-connections-status'];

/** Requirements for a Direct MCP connection, from the panel's status route. */
export function useMcpStatus() {
	return useQuery({
		queryKey: STATUS_KEY,
		retry: 1,
		queryFn: () => apiFetch({ path: `${BASE}/status` }),
	});
}

/**
 * Creates a connection. The response holds the connection's password, so the
 * mutation keeps nothing once the panel stops using it (gcTime 0).
 */
export function useCreateConnection() {
	return useMutation({
		gcTime: 0,
		mutationFn: (client) =>
			apiFetch({
				path: `${BASE}/connections`,
				method: 'POST',
				data: { client },
			}),
	});
}

/**
 * Installs and activates, or only activates, the MCP Adapter.
 * Both routes answer with the fresh status, which replaces the cached one.
 *
 * @param {'install'|'activate'} action Adapter route to call.
 */
export function useAdapterAction(action) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () =>
			apiFetch({ path: `${BASE}/adapter/${action}`, method: 'POST' }),
		onSuccess: (status) => queryClient.setQueryData(STATUS_KEY, status),
	});
}
