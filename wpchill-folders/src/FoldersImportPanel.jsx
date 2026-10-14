/**
 * Folders importers preview/apply panel (W3).
 */

import { useCallback, useEffect, useState } from '@wordpress/element';
import { Button, Notice, Spinner } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import apiFetch from '@wordpress/api-fetch';
import {
	applyImporterRequest,
	availableImporters,
	listImportersRequest,
	previewImporterRequest,
} from './foldersImporters';
import { restErrorMessage } from './folderTreeCrud';

/**
 * @param {{ onApplied?: () => void }} props Props.
 * @return {JSX.Element|null} Panel.
 */
export default function FoldersImportPanel({ onApplied }) {
	const [importers, setImporters] = useState([]);
	const [loading, setLoading] = useState(true);
	const [preview, setPreview] = useState(null);
	const [busyId, setBusyId] = useState('');
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');

	const refresh = useCallback(() => {
		setLoading(true);
		setError('');
		apiFetch(listImportersRequest())
			.then((rows) => {
				setImporters(Array.isArray(rows) ? rows : []);
			})
			.catch((err) => {
				setError(
					restErrorMessage(
						err,
						__(
							'Could not load Folders importers.',
							'wpchill-folders'
						)
					)
				);
			})
			.finally(() => setLoading(false));
	}, []);

	useEffect(() => {
		refresh();
	}, [refresh]);

	const available = availableImporters(importers);
	if (!loading && available.length === 0 && !error) {
		return null;
	}

	const runPreview = async (id) => {
		setBusyId(id);
		setError('');
		setNotice('');
		try {
			const data = await apiFetch(previewImporterRequest(id));
			setPreview(data);
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__(
						'Could not preview this Folders importer.',
						'wpchill-folders'
					)
				)
			);
		} finally {
			setBusyId('');
		}
	};

	const runApply = async (id) => {
		setBusyId(id);
		setError('');
		setNotice('');
		try {
			const result = await apiFetch(applyImporterRequest(id));
			setPreview(null);
			setNotice(
				sprintf(
					/* translators: 1: folders created, 2: memberships assigned */
					__(
						'Imported %1$d media folders and %2$d memberships. Source plugin data was left unchanged.',
						'wpchill-folders'
					),
					Number(result?.folders_created) || 0,
					Number(result?.memberships_assigned) || 0
				)
			);
			if (typeof onApplied === 'function') {
				onApplied();
			}
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__(
						'Could not apply this Folders importer.',
						'wpchill-folders'
					)
				)
			);
		} finally {
			setBusyId('');
		}
	};

	return (
		<div className="wpchill-folders-import-panel">
			<h3>{__('Import from other plugins', 'wpchill-folders')}</h3>
			<p className="wpchill-folders-import-panel__help">
				{__(
					'One-way import into media folders. Review before writing. Source data is not modified.',
					'wpchill-folders'
				)}
			</p>
			{error ? (
				<Notice
					status="error"
					isDismissible
					onRemove={() => setError('')}
				>
					{error}
				</Notice>
			) : null}
			{notice ? (
				<Notice
					status="success"
					isDismissible
					onRemove={() => setNotice('')}
				>
					{notice}
				</Notice>
			) : null}
			{loading ? <Spinner /> : null}
			<ul className="wpchill-folders-import-panel__list">
				{available.map((row) => (
					<li key={row.id}>
						<span>{row.label}</span>
						<Button
							variant="secondary"
							disabled={busyId === row.id}
							onClick={() => runPreview(row.id)}
						>
							{__('Preview', 'wpchill-folders')}
						</Button>
					</li>
				))}
			</ul>
			{preview ? (
				<div className="wpchill-folders-import-panel__preview">
					<p>
						{sprintf(
							/* translators: 1: importer label, 2: folder count, 3: membership count */
							__(
								'%1$s: %2$d media folders, %3$d memberships.',
								'wpchill-folders'
							),
							preview.label || preview.id,
							Number(preview.folder_count) || 0,
							Number(preview.membership_count) || 0
						)}
					</p>
					<ul>
						{(preview.folders || []).slice(0, 12).map((folder) => (
							<li key={folder.source_id}>
								{folder.name}
								{folder.member_count
									? ` (${folder.member_count})`
									: ''}
							</li>
						))}
					</ul>
					<div className="wpchill-folders-import-panel__actions">
						<Button
							variant="primary"
							disabled={busyId === preview.id}
							onClick={() => runApply(preview.id)}
						>
							{__('Import', 'wpchill-folders')}
						</Button>
						<Button
							variant="tertiary"
							onClick={() => setPreview(null)}
						>
							{__('Cancel', 'wpchill-folders')}
						</Button>
					</div>
				</div>
			) : null}
		</div>
	);
}
