/**
 * Storage connection REST helpers (wpchill-folders/v1).
 */

/**
 * @param {string} restUrl Base REST URL ending with namespace.
 * @param {string} [path]  Relative path.
 * @return {string}
 */
export function connectionsPath(restUrl, path = '') {
	const base = String(restUrl || '').replace(/\/?$/, '/');
	const suffix = String(path || '').replace(/^\//, '');
	return `${base}connections${suffix ? `/${suffix}` : ''}`;
}

/**
 * @param {unknown} connection Raw connection.
 * @return {{ id: string, endpoint: string, region: string, access_key: string, secret_key: string, bucket: string, has_secret: boolean }|null}
 */
export function normalizeConnection(connection) {
	if (!connection || typeof connection !== 'object') {
		return null;
	}
	const id = typeof connection.id === 'string' ? connection.id : '';
	if (!id) {
		return null;
	}
	return {
		id,
		endpoint: typeof connection.endpoint === 'string' ? connection.endpoint : '',
		region: typeof connection.region === 'string' ? connection.region : '',
		access_key:
			typeof connection.access_key === 'string' ? connection.access_key : '',
		secret_key:
			typeof connection.secret_key === 'string' ? connection.secret_key : '',
		bucket: typeof connection.bucket === 'string' ? connection.bucket : '',
		has_secret: connection.has_secret === true,
	};
}

/**
 * @param {unknown} payload List payload.
 * @return {Array<{ id: string, endpoint: string, region: string, access_key: string, secret_key: string, bucket: string }>}
 */
export function connectionsFromPayload(payload) {
	if (!payload || typeof payload !== 'object' || !Array.isArray(payload.connections)) {
		return [];
	}
	return payload.connections
		.map((row) => normalizeConnection(row))
		.filter(Boolean);
}

/**
 * @param {{ endpoint?: string, region?: string, access_key?: string, secret_key?: string, bucket?: string }} fields
 * @param {{ requireSecret?: boolean }} [opts]
 * @return {string|null} Error message or null when valid.
 */
export function validateConnectionFields(fields, { requireSecret = true } = {}) {
	if (!fields || typeof fields !== 'object') {
		return 'Connection fields are required.';
	}
	if (!String(fields.bucket || '').trim()) {
		return 'Bucket is required.';
	}
	if (!String(fields.region || '').trim()) {
		return 'Region is required.';
	}
	if (!String(fields.access_key || '').trim()) {
		return 'Access key is required.';
	}
	if (requireSecret && !String(fields.secret_key || '').trim()) {
		return 'Secret key is required.';
	}
	return null;
}

/**
 * Empty form state for add/edit.
 *
 * @param {Partial<{ endpoint: string, region: string, access_key: string, secret_key: string, bucket: string }>} [seed]
 * @return {{ endpoint: string, region: string, access_key: string, secret_key: string, bucket: string }}
 */
export function emptyConnectionForm(seed = {}) {
	return {
		endpoint: typeof seed.endpoint === 'string' ? seed.endpoint : '',
		region: typeof seed.region === 'string' ? seed.region : '',
		access_key: typeof seed.access_key === 'string' ? seed.access_key : '',
		secret_key: typeof seed.secret_key === 'string' ? seed.secret_key : '',
		bucket: typeof seed.bucket === 'string' ? seed.bucket : '',
	};
}
