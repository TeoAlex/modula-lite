import { __, sprintf } from '@wordpress/i18n';
import { Button, Notice } from '@wordpress/components';
import { closeSmall } from '@wordpress/icons';
import { gateLockHint } from '../../logic/proGateLock';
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
	return (
		<div className="modula-gallery-takeover__reorder-panel modula-gallery-takeover__reorder-panel--setup">
			<header className="modula-gallery-takeover__reorder-head">
				<div className="modula-gallery-takeover__reorder-head-text">
					<h2 className="modula-gallery-takeover__reorder-title">
						{__('Sort & order', 'modula-best-grid-gallery')}
					</h2>
					<p className="modula-gallery-takeover__reorder-hint">
						{__(
							'Choose where new images are inserted and how the gallery is sorted.',
							'modula-best-grid-gallery'
						)}
					</p>
				</div>
				<Button
					type="button"
					variant="tertiary"
					className="modula-gallery-takeover__reorder-head-close"
					icon={closeSmall}
					aria-label={__('Close panel', 'modula-best-grid-gallery')}
					onClick={() => closePanel()}
				/>
			</header>
			{errorMessage ? (
				<Notice
					className="modula-gallery-takeover__reorder-notice"
					status="error"
					isDismissible
					onRemove={clearError}
				>
					{errorMessage}
				</Notice>
			) : null}
			<div className="modula-gallery-takeover__reorder-body modula-gallery-takeover__reorder-body--setup">
				<section className="modula-gallery-takeover__reorder-setup-block">
					<h3 className="modula-gallery-takeover__reorder-setup-title">
						{__('New images', 'modula-best-grid-gallery')}
					</h3>
					<form.Field name={PREVIEW_UPLOAD_POSITION_FIELD}>
						{(fieldApi) => (
							<PreviewUploadPositionSegment
								value={fieldApi.state.value}
								onChange={(v) => fieldApi.handleChange(v)}
							/>
						)}
					</form.Field>
				</section>
				<section className="modula-gallery-takeover__reorder-setup-block">
					<h3 className="modula-gallery-takeover__reorder-setup-title">
						{__('Sort by', 'modula-best-grid-gallery')}
					</h3>
					<ul
						className="modula-gallery-takeover__reorder-setup-sort-list"
						aria-label={__(
							'Gallery sort mode',
							'modula-best-grid-gallery'
						)}
					>
						{sortRows.map((row) => {
							const actionable = pro && Boolean(galleryId);
							const badge = pro
								? null
								: {
										text: __(
											'Pro',
											'modula-best-grid-gallery'
										),
										variant: 'pro',
										hint: gateLockHint('needs_pro'),
									};
							const isCurrent = row.id === currentMode;
							return (
								<li key={row.id}>
									<button
										type="button"
										className={`modula-gallery-takeover__reorder-setup-sort-btn${
											isCurrent ? ' is-selected' : ''
										}${!actionable ? ' is-disabled' : ''}`}
										disabled={!actionable}
										aria-current={
											isCurrent ? 'true' : undefined
										}
										aria-label={
											badge && !actionable
												? sprintf(
														/* translators: 1: action label, 2: requirement note */
														__(
															'%1$s — %2$s',
															'modula-best-grid-gallery'
														),
														row.label,
														badge.hint
													)
												: undefined
										}
										title={
											badge && !actionable
												? badge.hint
												: undefined
										}
										onClick={() => {
											if (!actionable) {
												return;
											}
											onSortOptionClick(row.id);
										}}
									>
										<span className="modula-gallery-takeover__reorder-setup-sort-row">
											<span className="modula-gallery-takeover__reorder-setup-sort-label">
												{row.label}
											</span>
											{badge ? (
												<span
													className={`modula-gallery-takeover__reorder-setup-badge is-${badge.variant}`}
												>
													{badge.text}
												</span>
											) : null}
										</span>
									</button>
								</li>
							);
						})}
					</ul>
					{pro && galleryId && currentMode === 'manual' ? (
						<p className="modula-gallery-takeover__reorder-setup-manual-cta">
							<Button
								type="button"
								variant="secondary"
								onClick={onOpenManualReorder}
							>
								{__(
									'Open drag-and-drop reorder',
									'modula-best-grid-gallery'
								)}
							</Button>
						</p>
					) : null}
				</section>
			</div>
			<footer className="modula-gallery-takeover__reorder-foot">
				<Button
					type="button"
					variant="tertiary"
					onClick={() => closePanel()}
				>
					{__('Close', 'modula-best-grid-gallery')}
				</Button>
			</footer>
		</div>
	);
}
