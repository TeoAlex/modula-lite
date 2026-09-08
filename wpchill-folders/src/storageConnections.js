/**
 * Storage connection REST helpers (wpchill-folders/v1).
 */

export const CREATE_BUCKET_VALUE = '__create__';

/**
 * @param {string} restUrl Base REST URL ending with namespace.
 * @param {string} [path]  Relative path.
 * @return {string} Connections REST URL.
 */
export function connectionsPath(restUrl, path = '') {
	const base = String(restUrl || '').replace(/\/?$/, '/');
	const suffix = String(path || '').replace(/^\//, '');
	return `${base}connections${suffix ? `/${suffix}` : ''}`;
}

/**
 * @param {unknown} connection Raw connection.
 * @return {{ id: string, endpoint: string, region: string, access_key: string, secret_key: string, bucket: string, has_secret: boolean }|null} Normalized connection or null.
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
		endpoint:
			typeof connection.endpoint === 'string' ? connection.endpoint : '',
		region: typeof connection.region === 'string' ? connection.region : '',
		access_key:
			typeof connection.access_key === 'string'
				? connection.access_key
				: '',
		secret_key:
			typeof connection.secret_key === 'string'
				? connection.secret_key
				: '',
		bucket: typeof connection.bucket === 'string' ? connection.bucket : '',
		has_secret: connection.has_secret === true,
	};
}

/**
 * @param {unknown} payload List payload.
 * @return {Array<{ id: string, endpoint: string, region: string, access_key: string, secret_key: string, bucket: string }>} Connections.
 */
export function connectionsFromPayload(payload) {
	if (
		!payload ||
		typeof payload !== 'object' ||
		!Array.isArray(payload.connections)
	) {
		return [];
	}
	return payload.connections
		.map((row) => normalizeConnection(row))
		.filter(Boolean);
}

/**
 * @param {{ endpoint?: string, region?: string, access_key?: string, secret_key?: string, bucket?: string }} fields
 * @param {{ requireSecret?: boolean, requireBucket?: boolean }}                                              [opts]
 * @return {string|null} Error message or null when valid.
 */
export function validateConnectionFields(
	fields,
	{ requireSecret = true, requireBucket = true } = {}
) {
	if (!fields || typeof fields !== 'object') {
		return 'Connection fields are required.';
	}
	if (requireBucket && !String(fields.bucket || '').trim()) {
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
 * @return {{ endpoint: string, region: string, access_key: string, secret_key: string, bucket: string }} Form fields.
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

/**
 * @param {unknown} payload ListBuckets payload.
 * @return {string[]} Bucket names.
 */
export function bucketsFromPayload(payload) {
	if (
		!payload ||
		typeof payload !== 'object' ||
		!Array.isArray(payload.buckets)
	) {
		return [];
	}
	return payload.buckets.filter(
		(name) => typeof name === 'string' && name.trim() !== ''
	);
}

/**
 * @param {string[]}                                        buckets Listed names.
 * @param {{ storedBucket?: string, createLabel?: string }} [opts]
 * @return {Array<{ label: string, value: string }>} Select options including Create bucket.
 */
export function bucketDropdownOptions(
	buckets,
	{ storedBucket = '', createLabel = 'Create bucket' } = {}
) {
	const names = Array.isArray(buckets)
		? buckets.filter((name) => typeof name === 'string' && name !== '')
		: [];
	const stored = typeof storedBucket === 'string' ? storedBucket : '';
	if (stored && !names.includes(stored)) {
		names.unshift(stored);
	}
	const options = names.map((name) => ({ label: name, value: name }));
	options.push({ label: createLabel, value: CREATE_BUCKET_VALUE });
	return options;
}

/**
 * @param {string}              value     Selected dropdown value.
 * @param {{ bucket?: string }} [current]
 * @return {{ creating: boolean, bucket: string }} Selection to store.
 */
export function applyBucketSelection(value, { bucket = '' } = {}) {
	if (value === CREATE_BUCKET_VALUE) {
		return {
			creating: true,
			bucket: typeof bucket === 'string' ? bucket : '',
		};
	}
	return {
		creating: false,
		bucket: typeof value === 'string' ? value : '',
	};
}
