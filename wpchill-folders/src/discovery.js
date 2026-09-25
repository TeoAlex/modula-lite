/**
 * Discovery REST helpers (unused + content-hash duplicates).
 */

const DISCOVERY_UNUSED_PATH = '/wpchill-folders/v1/discovery/unused';
const DISCOVERY_DUPLICATES_PATH = '/wpchill-folders/v1/discovery/duplicates';

/**
 * @param {{ page?: number, perPage?: number }} [args] Pagination.
 * @return {{ path: string }} apiFetch request.
 */
export function unusedObjectsRequest({ page = 1, perPage = 40 } = {}) {
	const params = new URLSearchParams({
		page: String(page),
		per_page: String(perPage),
		enrich: '1',
	});
	return {
		path: `${DISCOVERY_UNUSED_PATH}?${params.toString()}`,
	};
}

/**
 * @return {{ path: string }} apiFetch request.
 */
export function duplicateGroupsRequest() {
	return {
		path: `${DISCOVERY_DUPLICATES_PATH}?enrich=1`,
	};
}
