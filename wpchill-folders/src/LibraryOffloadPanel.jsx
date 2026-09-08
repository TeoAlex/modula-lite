/**
 * Organizer library offload: current view and current selection.
 */

import { useState } from '@wordpress/element';
import {
	Button,
	Notice,
	SelectControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- ConfirmDialog for All-view library offload.
	__experimentalConfirmDialog as ConfirmDialog,
} from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import apiFetch from '@wordpress/api-fetch';
import { refreshFolderLibrary } from './applyFolderSelection';
import { parseAttachmentIds } from './attachmentAssign';
import { restErrorMessage } from './folderTreeCrud';
import {
	enqueueFolderOffload,
	enqueueLibraryTransfer,
	organizerSelectionOffloadAllowed,
	organizerViewOffloadAllowed,
	organizerViewOffloadNeedsConfirm,
	organizerViewUsesFolderOffload,
	organizerViewUsesLibraryTransfer,
	runLibraryOffloadBatches,
} from './libraryOffload';

/**
 * @param {Object}                               props              Props.
 * @param {Array<{ id: string, label: string }>} props.sourceGroups Visible storage connections.
 * @param {'all'|'uncategorized'|number|string}  props.selected     Selected organizer view.
 * @param {'grid'|'list'|'modal'}                props.libraryMode  Media Library mode.
 * @param {Object}                               [props.mediaFrame] wp.media frame.
 * @param {Function}                             [props.onFolderOffloadQueued] Refresh trees after enqueue.
 * @return {import('@wordpress/element').JSX.Element|null} Offload controls, or null when hidden.
 */
export default function LibraryOffloadPanel({
	sourceGroups,
	selected,
	libraryMode,
	mediaFrame,
	onFolderOffloadQueued,
}) {
	const groups = Array.isArray(sourceGroups) ? sourceGroups : [];
	const [connectionId, setConnectionId] = useState(
		groups[0] ? groups[0].id : ''
	);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [notice, setNotice] = useState('');
	const [confirmViewOpen, setConfirmViewOpen] = useState(false);

	const showSelection = organizerSelectionOffloadAllowed(selected, groups);
	const showView = organizerViewOffloadAllowed(selected, groups);
	if (groups.length === 0 || (!showSelection && !showView)) {
		return null;
	}

	const activeId = groups.some((group) => group.id === connectionId)
		? connectionId
		: groups[0].id;

	/**
	 * @param {{ scope: string, attachmentIds?: number[], folder?: unknown }} args Offload args.
	 * @return {Promise<void>}
	 */
	const run = async (args) => {
		setBusy(true);
		setError('');
		setNotice('');
		try {
			if (
				args.scope === 'view' &&
				organizerViewUsesFolderOffload(args.folder)
			) {
				await enqueueFolderOffload(apiFetch, args.folder, activeId);
				setNotice(
					__(
						'Folder offload queued. You can close this tab; progress continues in the background.',
						'wpchill-folders'
					)
				);
				if (typeof onFolderOffloadQueued === 'function') {
					onFolderOffloadQueued();
				}
				return;
			}

			if (
				args.scope === 'view' &&
				organizerViewUsesLibraryTransfer(args.folder)
			) {
				await enqueueLibraryTransfer(apiFetch, activeId);
				setNotice(
					__(
						'Entire library offload queued. You can close this tab; progress continues in the background.',
						'wpchill-folders'
					)
				);
				if (typeof onFolderOffloadQueued === 'function') {
					onFolderOffloadQueued();
				}
				return;
			}

			const totals = await runLibraryOffloadBatches(
				apiFetch,
				activeId,
				args
			);
			setNotice(
				sprintf(
					/* translators: 1: offloaded count, 2: skipped count, 3: failed count */
					__(
						'Offloaded %1$d. Skipped %2$d already on storage. %3$d failed.',
						'wpchill-folders'
					),
					totals.offloaded,
					totals.skipped,
					totals.failed
				)
			);
			if (libraryMode !== 'list') {
				refreshFolderLibrary(selected, mediaFrame);
			}
		} catch (err) {
			setError(
				restErrorMessage(
					err,
					__('Could not offload attachments.', 'wpchill-folders')
				)
			);
		} finally {
			setBusy(false);
		}
	};

	const onSelection = () => {
		const ids = parseAttachmentIds(
			typeof document !== 'undefined' ? document : null
		);
		if (ids.length === 0) {
			setError(__('Select attachments to offload.', 'wpchill-folders'));
			setNotice('');
			return;
		}
		run({ scope: 'selection', attachmentIds: ids });
	};

	const onView = () => {
		if (organizerViewOffloadNeedsConfirm(selected)) {
			setConfirmViewOpen(true);
			return;
		}
		run({ scope: 'view', folder: selected });
	};

	return (
		<div className="wpchill-folders-sidebar__offload">
			<p className="wpchill-folders-sidebar__offload-label">
				{__('Library offload', 'wpchill-folders')}
			</p>
			{groups.length > 1 ? (
				<SelectControl
					label={__('Storage connection', 'wpchill-folders')}
					value={activeId}
					options={groups.map((group) => ({
						label: group.label,
						value: group.id,
					}))}
					onChange={setConnectionId}
					disabled={busy}
					__nextHasNoMarginBottom
				/>
			) : null}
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
			<div className="wpchill-folders-sidebar__offload-actions">
				{showSelection ? (
					<Button
						variant="secondary"
						onClick={onSelection}
						disabled={busy}
						isBusy={busy}
					>
						{__('Offload selection', 'wpchill-folders')}
					</Button>
				) : null}
				{showView ? (
					<Button
						variant="secondary"
						onClick={onView}
						disabled={busy}
						isBusy={busy}
					>
						{__('Offload this view', 'wpchill-folders')}
					</Button>
				) : null}
			</div>
			<ConfirmDialog
				isOpen={confirmViewOpen}
				confirmButtonText={__('Offload this view', 'wpchill-folders')}
				onConfirm={async () => {
					setConfirmViewOpen(false);
					await run({ scope: 'view', folder: selected });
				}}
				onCancel={() => setConfirmViewOpen(false)}
			>
				{__(
					'Offload every attachment in All onto this storage connection? Local originals are removed after a successful copy.',
					'wpchill-folders'
				)}
			</ConfirmDialog>
		</div>
	);
}
