/**
 * Full-width editor chrome: exit / save, centered title + status, advanced toggle, preview viewport tools.
 */
import { __ } from '@wordpress/i18n';
import { Button, ToggleControl } from '@wordpress/components';
import { desktop, help, mobile, tablet } from '@wordpress/icons';
import { SavePrimaryButton } from './EditorSaveBar';

/**
 * @param {Object}                          props
 * @param {string}                          props.postTitle
 * @param {string}                          props.postTypeSingular
 * @param {string}                          props.postStatusLabel
 * @param {string}                          props.adminUrl
 * @param {string}                          [props.docsUrl]
 * @param {'desktop'|'tablet'|'mobile'}     props.previewViewport
 * @param {(v: 'desktop'|'tablet'|'mobile') => void} props.onPreviewViewportChange
 * @param {boolean}                         [props.showAdvancedToggle]
 * @param {boolean}                         [props.showAdvanced]
 * @param {(v: boolean) => void}            [props.onShowAdvancedChange]
 */
export default function GalleryTakeoverTopBar({
	postTitle,
	postTypeSingular,
	postStatusLabel,
	adminUrl,
	docsUrl = '',
	previewViewport,
	onPreviewViewportChange,
	showAdvancedToggle = false,
	showAdvanced = false,
	onShowAdvancedChange,
}) {
	const title =
		postTitle || __('Untitled gallery', 'modula-best-grid-gallery');
	const metaLine =
		postTypeSingular && postStatusLabel
			? `${postTypeSingular} • ${postStatusLabel}`
			: postStatusLabel || postTypeSingular || '';

	return (
		<header className="modula-gallery-takeover__topbar" role="banner">
			<div className="modula-gallery-takeover__topbar-inner">
				<div className="modula-gallery-takeover__topbar-left">
					<a
						className="modula-gallery-takeover__topbar-exit"
						href={adminUrl}
					>
						{__('Exit', 'modula-best-grid-gallery')}
					</a>
					<SavePrimaryButton
						className="modula-gallery-takeover__topbar-save"
						variant="tertiary"
						label={__('Save', 'modula-best-grid-gallery')}
					/>
				</div>

				<div className="modula-gallery-takeover__topbar-center">
					<h1
						className="modula-gallery-takeover__topbar-title"
						id="modula-takeover-topbar-title"
					>
						{title}
					</h1>
					{metaLine ? (
						<p className="modula-gallery-takeover__topbar-meta">
							{metaLine}
						</p>
					) : null}
				</div>

				<div className="modula-gallery-takeover__topbar-right">
					{showAdvancedToggle && typeof onShowAdvancedChange === 'function' ? (
						<div className="modula-gallery-takeover__topbar-advanced modula-gallery-takeover__advanced-toggle">
							<ToggleControl
								__nextHasNoMarginBottom
								label={__(
									'Advanced settings',
									'modula-best-grid-gallery'
								)}
								checked={showAdvanced}
								onChange={onShowAdvancedChange}
							/>
						</div>
					) : null}
					<div
						className="modula-gallery-takeover__topbar-viewport"
						role="group"
						aria-label={__(
							'Preview width',
							'modula-best-grid-gallery'
						)}
					>
						<Button
							type="button"
							variant="tertiary"
							className="modula-gallery-takeover__topbar-icon-btn"
							isPressed={previewViewport === 'desktop'}
							icon={desktop}
							label={__(
								'Desktop preview',
								'modula-best-grid-gallery'
							)}
							onClick={() => onPreviewViewportChange('desktop')}
						/>
						<Button
							type="button"
							variant="tertiary"
							className="modula-gallery-takeover__topbar-icon-btn"
							isPressed={previewViewport === 'tablet'}
							icon={tablet}
							label={__(
								'Tablet preview',
								'modula-best-grid-gallery'
							)}
							onClick={() => onPreviewViewportChange('tablet')}
						/>
						<Button
							type="button"
							variant="tertiary"
							className="modula-gallery-takeover__topbar-icon-btn"
							isPressed={previewViewport === 'mobile'}
							icon={mobile}
							label={__(
								'Mobile preview',
								'modula-best-grid-gallery'
							)}
							onClick={() => onPreviewViewportChange('mobile')}
						/>
					</div>
					{docsUrl ? (
						<Button
							variant="tertiary"
							className="modula-gallery-takeover__topbar-icon-btn"
							icon={help}
							href={docsUrl}
							target="_blank"
							rel="noopener noreferrer"
							label={__(
								'Documentation (opens in a new tab)',
								'modula-best-grid-gallery'
							)}
						/>
					) : null}
				</div>
			</div>
			<div
				className="modula-gallery-takeover__topbar-accent"
				aria-hidden="true"
			/>
		</header>
	);
}
