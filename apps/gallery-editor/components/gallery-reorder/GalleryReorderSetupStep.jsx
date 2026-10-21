/**
 * Sort & order setup step — settings-column takeover (new images + sort modes).
 */
import { __ } from '@wordpress/i18n';
import { Button, ChoiceList, Notice, PlanBadge } from 'admin-ui';
import { SettingsPanelHeader } from 'editor-shell';
import ItemEditCard from '../gallery-item-edit-panel/ItemEditCard';
import PreviewUploadPositionSegment, {
	PREVIEW_UPLOAD_POSITION_FIELD,
} from '../preview/PreviewUploadPositionSegment';

/**
 * @param {{
 *   form: import('@tanstack/react-form').ReactFormExtendedApi,
 *   closePanel: () => void,
 *   errorMessage: string,
 *   clearError: () => void,
 *   pro: boolean,
 *   galleryId: number,
 *   currentMode: string,
 *   sortRows: Array<{ id: string, label: string }>,
 *   onSortOptionClick: (rowId: string) => void,
 *   onOpenManualReorder: () => void,
 * }} props
 */
export default function GalleryReorderSetupStep({
	form,
	closePanel,
	errorMessage,
	clearError,
	pro,
	galleryId,
	currentMode,
	sortRows,
	onSortOptionClick,
	onOpenManualReorder,
}) {
	const canSort = pro && Boolean(galleryId);
	// Lite lists the modes, locked, each with the PRO pill.
	const proBadge = pro ? null : (
		<PlanBadge
			plan={__('PRO', 'modula-best-grid-gallery')}
			tone="outline"
		/>
	);
	const sortOptions = sortRows.map((row) => ({
		value: row.id,
		label: row.label,
		badge: proBadge,
	}));

	// The image panel's class brings its cards, rows, 3px buttons and the ink
	// primary.
	return (
		<div className="modula-settings-panel modula-gallery-item-edit-panel modula-gallery-reorder-sidebar">
			<SettingsPanelHeader
				title={__('Sort & order', 'modula-best-grid-gallery')}
				description={__(
					'Choose where new images are inserted and how the gallery is sorted.',
					'modula-best-grid-gallery'
				)}
				isNested
				parentTitle={__('Gallery', 'modula-best-grid-gallery')}
				onBack={closePanel}
			/>
			{errorMessage ? (
				<Notice
					tone="error"
					role="alert"
					onDismiss={clearError}
					className="modula-gallery-reorder-sidebar__notice"
				>
					{errorMessage}
				</Notice>
			) : null}
			<div className="modula-settings-panel__scroll modula-gallery-reorder-sidebar__scroll">
				<ItemEditCard>
					<form.Field name={PREVIEW_UPLOAD_POSITION_FIELD}>
						{(fieldApi) => (
							<PreviewUploadPositionSegment
								value={fieldApi.state.value}
								onChange={(v) => fieldApi.handleChange(v)}
							/>
						)}
					</form.Field>
				</ItemEditCard>
				<ItemEditCard title={__('Sort by', 'modula-best-grid-gallery')}>
					<ChoiceList
						aria-label={__(
							'Gallery sort mode',
							'modula-best-grid-gallery'
						)}
						options={sortOptions}
						value={currentMode}
						onChange={onSortOptionClick}
						disabled={!canSort}
					/>
					{canSort && currentMode === 'manual' ? (
						<div className="modula-gallery-reorder-sidebar__manual-cta">
							<Button
								className="modula-gallery-item-edit-panel__wide-button"
								onClick={onOpenManualReorder}
							>
								{__(
									'Open drag-and-drop reorder',
									'modula-best-grid-gallery'
								)}
							</Button>
						</div>
					) : null}
				</ItemEditCard>
			</div>
			<div className="modula-gallery-item-edit-panel__footer">
				<div className="modula-gallery-item-edit-panel__footer-end">
					<Button onClick={closePanel}>
						{__('Close', 'modula-best-grid-gallery')}
					</Button>
				</div>
			</div>
		</div>
	);
}
