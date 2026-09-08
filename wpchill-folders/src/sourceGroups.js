/**
 * Source groups besides All / Uncategorized / media folders.
 * Hidden unless the host init() storage entitlement is true.
 */

const SOURCE_GROUPS_COLLECTION_PATH = '/wpchill-folders/v1/source-groups';

/**
 * @param {{ storage?: unknown, sourceGroups?: unknown }} [args] Boot data.
 * @return {Array<{ id: string, label: string }>} Groups shown in the sidebar.
 */
export function visibleSourceGroups({ storage, sourceGroups } = {}) {
	if (storage !== true) {
		return [];
	}
	if (!Array.isArray(sourceGroups)) {
		return [];
	}

	return sourceGroups
		.filter(
			(group) =>
				group &&
				typeof group.id === 'string' &&
				group.id !== '' &&
				typeof group.label === 'string'
		)
		.map((group) => ({
			id: group.id,
			label: group.label,
		}));
}

/**
 * @param {unknown} groupId     Source group id.
 * @param {unknown} [parentKey] Remote prefix, empty for the group root.
 * @return {string} View token for the group root or a remote prefix.
 */
export function sourceGroupPrefixView(groupId, parentKey = '') {
	const id = typeof groupId === 'string' ? groupId : '';
	const prefix = typeof parentKey === 'string' ? parentKey : '';
	if (id === '') {
		return '';
	}
	return prefix === '' ? id : `${id}::${prefix}`;
}

/**
 * @param {unknown}               view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {{ groupId: string, parentKey: string }|null} Parsed storage view, or null.
 */
export function parseSourceGroupView(view, groups) {
	if (typeof view !== 'string' || !Array.isArray(groups)) {
		return null;
	}

	for (const group of groups) {
		if (!group || typeof group.id !== 'string' || group.id === '') {
			continue;
		}
		if (view === group.id) {
			return { groupId: group.id, parentKey: '' };
		}
		const token = `${group.id}::`;
		if (view.startsWith(token)) {
			return {
				groupId: group.id,
				parentKey: view.slice(token.length),
			};
		}
	}

	return null;
}

/**
 * @param {unknown}               view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {boolean} Whether the view is a source group root.
 */
export function isSourceGroupView(view, groups) {
	const parsed = parseSourceGroupView(view, groups);
	return parsed !== null && parsed.parentKey === '';
}

/**
 * @param {unknown}               view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {boolean} Whether the view is a remote prefix.
 */
export function isRemotePrefixView(view, groups) {
	const parsed = parseSourceGroupView(view, groups);
	return parsed !== null && parsed.parentKey !== '';
}

/**
 * Source group root or a remote prefix — not a media folder view.
 *
 * @param {unknown}               view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {boolean} Whether the view belongs to the storage organizer.
 */
export function isStorageOrganizerView(view, groups) {
	return parseSourceGroupView(view, groups) !== null;
}

/**
 * @param {unknown} groupId     Source group id.
 * @param {unknown} [parentKey] Remote prefix.
 * @return {{ path: string, method: string }} Prefix-scoped children request.
 */
export function sourceGroupChildrenRequest(groupId, parentKey = '') {
	const id = encodeURIComponent(String(groupId || ''));
	let path = `${SOURCE_GROUPS_COLLECTION_PATH}/${id}/children`;
	if (typeof parentKey === 'string' && parentKey !== '') {
		path += `?parent_key=${encodeURIComponent(parentKey)}`;
	}
	return {
		path,
		method: 'GET',
	};
}

/**
 * Source group root or remote prefix uses offload transfer instead of media_handle_upload.
 *
 * @param {unknown}               view   Selected view.
 * @param {Array<{ id: string }>} groups Visible source groups.
 * @return {boolean} Whether upload should go to the provider.
 */
export function usesOffloadTransfer(view, groups) {
	return parseSourceGroupView(view, groups) !== null;
}

/**
 * @param {unknown} groupId     Source group id.
 * @param {unknown} [parentKey] Remote prefix.
 * @return {{ path: string, method: string, data: Object }} Transfer request.
 */
export function offloadTransferRequest(groupId, parentKey = '') {
	const id = encodeURIComponent(String(groupId || ''));
	const data = {};
	if (typeof parentKey === 'string' && parentKey !== '') {
		data.parent_key = parentKey;
	}
	return {
		path: `${SOURCE_GROUPS_COLLECTION_PATH}/${id}/transfer`,
		method: 'POST',
		data,
	};
}

/**
 * @param {unknown} restUrl REST collection base (`…/wpchill-folders/v1/`).
 * @param {unknown} groupId Source group id.
 * @return {string} Absolute or rooted transfer URL for plupload.
 */
export function offloadTransferUrl(restUrl, groupId) {
	const { path } = offloadTransferRequest(groupId, '');
	const suffix = path.replace(/^\/wpchill-folders\/v1\//, '');
	const base = typeof restUrl === 'string' ? restUrl : '';
	try {
		const root = base.endsWith('/') ? base : `${base}/`;
		return new URL(suffix, root).toString();
	} catch (err) {
		return `${base.replace(/\/$/, '')}/${suffix}`;
	}
}

/**
 * @param {unknown} groupId     Source group id.
 * @param {unknown} key         Remote object key.
 * @param {unknown} [folderId]  Optional media folder id.
 * @return {{ path: string, method: string, data: Object }} Ingest request.
 */
export function ingestRequest(groupId, key, folderId) {
	const id = encodeURIComponent(String(groupId || ''));
	const data = {
		key: typeof key === 'string' ? key : '',
	};
	const folder = Number(folderId);
	if (Number.isInteger(folder) && folder > 0) {
		data.folder_id = folder;
	}
	return {
		path: `${SOURCE_GROUPS_COLLECTION_PATH}/${id}/ingest`,
		method: 'POST',
		data,
	};
}

/**
 * @param {unknown} payload REST children body.
 * @return {Array<{ key: string, name: string, kind: 'prefix'|'object', ingested: boolean }>} Visible children.
 */
export function childrenFromPayload(payload) {
	if (
		!payload ||
		typeof payload !== 'object' ||
		!Array.isArray(payload.children)
	) {
		return [];
	}

	return payload.children
		.filter(
			(row) =>
				row &&
				typeof row.key === 'string' &&
				row.key !== '' &&
				(row.kind === 'prefix' || row.kind === 'object')
		)
		.map((row) => ({
			key: row.key,
			name:
				typeof row.name === 'string' && row.name !== ''
					? row.name
					: row.key,
			kind: row.kind,
			ingested: row.ingested === true,
		}));
}

/**
 * @param {unknown} ingested Ingested flag from REST.
 * @return {boolean} Whether the ingested badge should render.
 */
export function ingestedBadgeVisible(ingested) {
	return ingested === true;
}
