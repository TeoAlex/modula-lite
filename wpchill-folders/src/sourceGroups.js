/**
 * Source groups besides All / Uncategorized / media folders.
 * Hidden unless the host init() storage entitlement is true.
 */

const SOURCE_GROUPS_COLLECTION_PATH = '/wpchill-folders/v1/source-groups';

/**
 * Host storage entitlement from boot data.
 * wp_localize_script stringifies PHP true to "1".
 *
 * @param {unknown} storage Boot storage flag.
 * @return {boolean} Whether storage UI and source groups are on.
 */
export function isStorageEnabled(storage) {
	return storage === true || storage === 1 || storage === '1';
}

/**
 * @param {{ storage?: unknown, sourceGroups?: unknown }} [args] Boot data.
 * @return {Array<{ id: string, label: string }>} Groups shown in the sidebar.
 */
export function visibleSourceGroups({ storage, sourceGroups } = {}) {
	if (!isStorageEnabled(storage)) {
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
 * @param {unknown} view           Selected view.
 * @param {unknown} sourceChildren Loaded source-group children by group id.
 * @return {{ groupId: string, parentKey: string, folderId: number }|null} Transfer target.
 */
export function storageResidenceTransferTarget(view, sourceChildren) {
	const folderId = Number(view);
	if (!Number.isInteger(folderId) || folderId <= 0) {
		return null;
	}
	if (!sourceChildren || typeof sourceChildren !== 'object') {
		return null;
	}

	for (const [groupId, groupMap] of Object.entries(sourceChildren)) {
		if (!groupMap || typeof groupMap !== 'object' || groupId === '') {
			continue;
		}
		for (const nodes of Object.values(groupMap)) {
			if (!Array.isArray(nodes)) {
				continue;
			}
			const match = nodes.find(
				(node) =>
					node &&
					node.kind === 'folder' &&
					Number(node.folderId) === folderId &&
					typeof node.key === 'string' &&
					node.key !== ''
			);
			if (match) {
				return {
					groupId,
					parentKey: match.key,
					folderId,
				};
			}
		}
	}

	return null;
}

/**
 * Source group root, remote prefix, or storage-residence media folder uses offload transfer.
 *
 * @param {unknown}               view             Selected view.
 * @param {Array<{ id: string }>} groups           Visible source groups.
 * @param {unknown}               [sourceChildren] Loaded source-group children.
 * @return {boolean} Whether upload should go to the provider.
 */
export function usesOffloadTransfer(view, groups, sourceChildren) {
	if (parseSourceGroupView(view, groups) !== null) {
		return true;
	}
	return storageResidenceTransferTarget(view, sourceChildren) !== null;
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
 * @param {unknown} groupId    Source group id.
 * @param {unknown} key        Remote object key.
 * @param {unknown} [folderId] Optional media folder id.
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
 * @return {Array<{ key: string, name: string, kind: 'prefix'|'object'|'folder', ingested: boolean, folderId?: number }>} Visible children.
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
				(row.kind === 'prefix' ||
					row.kind === 'object' ||
					row.kind === 'folder')
		)
		.map((row) => {
			const folderId = Number(row.folder_id);
			const child = {
				key: row.key,
				name:
					typeof row.name === 'string' && row.name !== ''
						? row.name
						: row.key,
				kind: row.kind,
				ingested: row.ingested === true,
			};
			if (
				row.kind === 'folder' &&
				Number.isInteger(folderId) &&
				folderId > 0
			) {
				child.folderId = folderId;
			}
			return child;
		});
}

/**
 * @param {unknown} ingested Ingested flag from REST.
 * @return {boolean} Whether the ingested badge should render.
 */
export function ingestedBadgeVisible(ingested) {
	return ingested === true;
}

/**
 * @param {unknown} groupId Source group id.
 * @param {unknown} node    Source-group child row.
 * @return {string|number} Selected view for that child.
 */
export function sourceGroupChildView(groupId, node) {
	if (!node || typeof node !== 'object') {
		return '';
	}
	if (node.kind === 'folder') {
		const folderId = Number(node.folderId);
		if (Number.isInteger(folderId) && folderId > 0) {
			return folderId;
		}
	}
	if (node.kind === 'prefix') {
		return sourceGroupPrefixView(groupId, node.key);
	}
	return '';
}

/**
 * @param {unknown} view           Selected view.
 * @param {unknown} sourceChildren Loaded source-group children by group id.
 * @return {boolean} Whether the view is a storage-residence media folder.
 */
export function isStorageResidenceFolderView(view, sourceChildren) {
	const folderId = Number(view);
	if (!Number.isInteger(folderId) || folderId <= 0) {
		return false;
	}
	if (!sourceChildren || typeof sourceChildren !== 'object') {
		return false;
	}

	for (const groupMap of Object.values(sourceChildren)) {
		if (!groupMap || typeof groupMap !== 'object') {
			continue;
		}
		for (const nodes of Object.values(groupMap)) {
			if (!Array.isArray(nodes)) {
				continue;
			}
			if (
				nodes.some(
					(node) =>
						node &&
						node.kind === 'folder' &&
						Number(node.folderId) === folderId
				)
			) {
				return true;
			}
		}
	}

	return false;
}
