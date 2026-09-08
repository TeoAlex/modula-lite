/**
 * Organizer uningest and cloud delete for ingested attachments.
 */

import { useState } from '@wordpress/element';
import {
	Button,
	Notice,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- ConfirmDialog for irreversible actions.
	__experimentalConfirmDialog as ConfirmDialog,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import apiFetch from '@wordpress/api-fetch';
import { refreshFolderLibrary } from './applyFolderSelection';
import { parseAttachmentIds } from './attachmentAssign';
import {
	cloudDeleteNeedsConfirm,
	defaultIngestedDestructiveAction,
	ingestedMediaActionsAllowed,
	runIngestedDestructiveAction,
} from './cloudDelete';
import { restErrorMessage } from './folderTreeCrud';

/**
 * @param {Object}                               props              Props.
 * @param {Array<{ id: string, label: string }>} props.sourceGroups Visible storage connections.
 * @param {'all'|'uncategorized'|number|string}  props.selected     Selected organizer view.
 * @param {'grid'|'list'|'modal'}                props.libraryMode  Media Library mode.
 * @param {Object}                               [props.mediaFrame] wp.media frame.
 * @param {boolean}                              [props.storage]    Host storage entitlement.
 * @return {import('@wordpress/element').JSX.Element|null} Actions, or null when hidden.
 */
export default function CloudDeletePanel({
	sourceGroups,
	selected,
	libraryMode,
	mediaFrame,
	storage = false,
}) {
	const groups = Array.isArray(sourceGroups) ? sourceGroups : [];
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');
	const [confirmAction, setConfirmAction] = useState(null);

	if (
		!ingestedMediaActionsAllowed({
			view: selected,
			groups,
			libraryMode,
			storage,
		})
	) {
		return null;
	}

	/**
	 * @param {'uningest'|'delete-from-bucket'} action Action id.
	 * @return {Promise<void>}
	 */
	const run = async (action) => {
		const ids = parseAttachmentIds(
			typeof document !== 'undefined' ? document : null
		);
		if (ids.length === 0) {
			setError(__('Select ingested attachments.', 'wpchill-folders'));
			setNotice('');
			return;
		}

		setBusy(true);
		setError('');
		setNotice('');
		try {
			const totals = await runIngestedDestructiveAction(
				apiFetch,
				action,
				ids
			);
			setNotice(
				sprintf(
					/* translators: 1: completed count, 2: skipped count, 3: failed count */
					__(
						'Updated %1$d. Skipped %2$d not ingested. %3$d failed.',
						'wpchill-folders'
					),
					totals.done,
					totals.skipped,
					totals.failed
				)
			);
			if (libraryMode !== 'list' && totals.done > 0) {
				refreshFolderLibrary(selected, mediaFrame);
			}
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__(
						'Could not update ingested attachments.',
						'wpchill-folders'
					)
				)
			);
		} finally {
			setBusy(false);
		}
	};

	const requestAction = (action) => {
		const ids = parseAttachmentIds(
			typeof document !== 'undefined' ? document : null
		);
		if (ids.length === 0) {
			setError(__('Select ingested attachments.', 'wpchill-folders'));
			setNotice('');
			return;
		}
		if (cloudDeleteNeedsConfirm(action)) {
			setConfirmAction(action);
			return;
		}
		run(action);
	};

	const onDefault = () => {
		requestAction(defaultIngestedDestructiveAction());
	};

	const onBucket = () => {
		requestAction('delete-from-bucket');
	};

	const confirmLabel =
		confirmAction === 'delete-from-bucket'
			? __('Delete from bucket and WordPress', 'wpchill-folders')
			: __('Remove from Media Library', 'wpchill-folders');

	const confirmMessage =
		confirmAction === 'delete-from-bucket'
			? __(
					'Delete the selected attachments from WordPress and from the bucket? This cannot be undone.',
					'wpchill-folders'
				)
			: __(
					'Remove the selected attachments from the Media Library? Files stay in the bucket. You can ingest them again later.',
					'wpchill-folders'
				);

	return (
		<div className="wpchill-folders-sidebar__cloud-delete">
			<p className="wpchill-folders-sidebar__cloud-delete-label">
				{__('Ingested attachments', 'wpchill-folders')}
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
			<div className="wpchill-folders-sidebar__cloud-delete-actions">
				<div className="wpchill-folders-sidebar__cloud-delete-action">
					<Button
						variant="secondary"
						onClick={onDefault}
						disabled={busy}
						isBusy={busy}
					>
						{__('Remove from Media Library', 'wpchill-folders')}
					</Button>
					<p className="wpchill-folders-sidebar__cloud-delete-help">
						{__(
							'Remove the WordPress attachments. Files stay in the bucket.',
							'wpchill-folders'
						)}
					</p>
				</div>
				<div className="wpchill-folders-sidebar__cloud-delete-action">
					<Button
						variant="secondary"
						isDestructive
						onClick={onBucket}
						disabled={busy}
						isBusy={busy}
					>
						{__(
							'Delete from bucket and WordPress',
							'wpchill-folders'
						)}
					</Button>
					<p className="wpchill-folders-sidebar__cloud-delete-help">
						{__(
							'Delete the files from the bucket and from WordPress. This cannot be undone.',
							'wpchill-folders'
						)}
					</p>
				</div>
			</div>
			<ConfirmDialog
				isOpen={Boolean(confirmAction)}
				confirmButtonText={confirmLabel}
				onConfirm={async () => {
					const action = confirmAction;
					setConfirmAction(null);
					await run(action);
				}}
				onCancel={() => setConfirmAction(null)}
			>
				{confirmMessage}
			</ConfirmDialog>
		</div>
	);
}
