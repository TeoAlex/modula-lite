/**
 * Collection REST helpers. A collection is a coloured label, not a media folder.
 */

const COLLECTIONS_PATH = '/wpchill-folders/v1/collections';

/**
 * @param {{ name: string, color?: string }} args Args.
 * @return {{ path: string, method: string, data: { name: string, color?: string } }} apiFetch request.
 */
export function createCollectionRequest({ name, color }) {
	const data = { name };
	if (color) {
		data.color = color;
	}
	return {
		path: COLLECTIONS_PATH,
		method: 'POST',
		data,
	};
}

/**
 * @param {{ collectionId: number, objectId: number, objectType?: string }} args Args.
 * @return {{ path: string, method: string, data: { object_id: number, object_type: string } }} apiFetch request.
 */
export function labelCollectionRequest({
	collectionId,
	objectId,
	objectType = 'attachment',
}) {
	return {
		path: `${COLLECTIONS_PATH}/${collectionId}/labels`,
		method: 'POST',
		data: {
			object_id: objectId,
			object_type: objectType,
		},
	};
}

/**
 * @param {{ collectionId: number, objectId: number, objectType?: string }} args Args.
 * @return {{ path: string, method: string, data: { object_id: number, object_type: string } }} apiFetch request.
 */
export function unlabelCollectionRequest({
	collectionId,
	objectId,
	objectType = 'attachment',
}) {
	return {
		path: `${COLLECTIONS_PATH}/${collectionId}/labels`,
		method: 'DELETE',
		data: {
			object_id: objectId,
			object_type: objectType,
		},
	};
}

/**
 * @param {{ collectionId: number, page?: number, perPage?: number }} args Args.
 * @return {{ path: string }} apiFetch request.
 */
export function collectionObjectsRequest({
	collectionId,
	page = 1,
	perPage = 40,
}) {
	const params = new URLSearchParams({
		page: String(page),
		per_page: String(perPage),
		enrich: '1',
	});
	return {
		path: `${COLLECTIONS_PATH}/${collectionId}/objects?${params.toString()}`,
	};
}

/**
 * @return {{ path: string }} apiFetch request.
 */
export function listCollectionsRequest() {
	return { path: COLLECTIONS_PATH };
}
