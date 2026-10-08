/**
 * Organizer library offload: current view and current selection.
 */

import { useState } from '@wordpress/element';
import {
	Button,
	Notice,
	SelectControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- ConfirmDialog for irreversible offloads.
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
	libraryOffloadSectionPlan,
	organizerViewOffloadLabel,
	organizerViewUsesFolderOffload,
	organizerViewUsesLibraryTransfer,
	runLibraryOffloadBatches,
	selectionOffloadNeedsConfirm,
} from './libraryOffload';

/**
 * @param {Object}                               props                         Props.
 * @param {Array<{ id: string, label: string }>} props.sourceGroups            Visible storage connections.
 * @param {'all'|'uncategorized'|number|string}  props.selected                Selected organizer view.
 * @param {'grid'|'list'|'modal'}                props.libraryMode             Media Library mode.
 * @param {Object}                               [props.mediaFrame]            wp.media frame.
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
	const [confirmAction, setConfirmAction] = useState(null);

	const sections = libraryOffloadSectionPlan(selected, groups);
	if (groups.length === 0 || sections.length === 0) {
		return null;
	}

	const activeId = groups.some((group) => group.id === connectionId)
		? connectionId
		: groups[0].id;
	const viewLabelKey = organizerViewOffloadLabel(selected);
	const isEntireLibrary = organizerViewUsesLibraryTransfer(selected);
	const viewButtonLabel =
		viewLabelKey === 'Offload entire library'
			? __('Offload entire library', 'wpchill-folders')
			: __('Offload this folder', 'wpchill-folders');
	const viewHelp = isEntireLibrary
		? __(
				'Copy every attachment onto this storage connection. Media folders stay local. Local originals are removed after a successful copy.',
				'wpchill-folders'
			)
		: __(
				'Move this media folder onto the storage connection and copy its files, including subfolders. Local originals are removed after a successful copy.',
				'wpchill-folders'
			);
	const viewConfirmMessage = isEntireLibrary
		? __(
				'Offload every attachment in the Media Library onto this storage connection? Local originals are removed after a successful copy. Media folders stay local.',
				'wpchill-folders'
			)
		: __(
				'Offload this folder onto the storage connection? The folder will live under that connection, including subfolders. Local originals are removed after a successful copy.',
				'wpchill-folders'
			);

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
		if (selectionOffloadNeedsConfirm()) {
			setConfirmAction('selection');
			return;
		}
		run({ scope: 'selection', attachmentIds: ids });
	};

	const onView = () => {
		setConfirmAction('view');
	};

	const confirmButtonText =
		confirmAction === 'selection'
			? __('Offload selection', 'wpchill-folders')
			: viewButtonLabel;

	const confirmMessage =
		confirmAction === 'selection'
			? __(
					'Offload the selected attachments onto this storage connection? Local originals are removed after a successful copy.',
					'wpchill-folders'
				)
			: viewConfirmMessage;

	return (
		<div className="wpchill-folders-sidebar__offload">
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
			{sections.map((section) => (
				<div
					key={section.id}
					className="wpchill-folders-sidebar__offload-section"
				>
					<p className="wpchill-folders-sidebar__offload-label">
						{section.heading === 'Folder offload'
							? __('Folder offload', 'wpchill-folders')
							: __('Library offload', 'wpchill-folders')}
					</p>
					{section.actions.includes('selection') ? (
						<div className="wpchill-folders-sidebar__offload-action">
							<Button
								variant="secondary"
								onClick={onSelection}
								disabled={busy}
								isBusy={busy}
							>
								{__('Offload selection', 'wpchill-folders')}
							</Button>
							<p className="wpchill-folders-sidebar__offload-help">
								{__(
									'Copy the checked attachments onto this storage connection. Local originals are removed after a successful copy. Media folders stay where they are.',
									'wpchill-folders'
								)}
							</p>
						</div>
					) : null}
					{section.actions.includes('view') ? (
						<div className="wpchill-folders-sidebar__offload-action">
							<Button
								variant="secondary"
								onClick={onView}
								disabled={busy}
								isBusy={busy}
							>
								{viewButtonLabel}
							</Button>
							<p className="wpchill-folders-sidebar__offload-help">
								{viewHelp}
							</p>
						</div>
					) : null}
				</div>
			))}
			<ConfirmDialog
				isOpen={Boolean(confirmAction)}
				confirmButtonText={confirmButtonText}
				onConfirm={async () => {
					const action = confirmAction;
					setConfirmAction(null);
					if (action === 'selection') {
						const ids = parseAttachmentIds(
							typeof document !== 'undefined' ? document : null
						);
						if (ids.length === 0) {
							setError(
								__(
									'Select attachments to offload.',
									'wpchill-folders'
								)
							);
							return;
						}
						await run({ scope: 'selection', attachmentIds: ids });
						return;
					}
					await run({ scope: 'view', folder: selected });
				}}
				onCancel={() => setConfirmAction(null)}
			>
				{confirmMessage}
			</ConfirmDialog>
		</div>
	);
}
