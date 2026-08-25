/**
 * Redesign canvas toolbar above the album preview artboard (milestone 1: viewport only).
 */
import { __ } from '@wordpress/i18n';
import { Icon, desktop, mobile, tablet } from '@wordpress/icons';
import { IconButton } from 'shared-ui';

const VIEWPORTS = /** @type {const} */ ([
	{
		id: 'desktop',
		icon: desktop,
		label: __('Desktop preview', 'modula-pro'),
	},
	{
		id: 'tablet',
		icon: tablet,
		label: __('Tablet preview', 'modula-pro'),
	},
	{
		id: 'mobile',
		icon: mobile,
		label: __('Mobile preview', 'modula-pro'),
	},
]);

/**
 * @param {{
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 *   onPreviewViewportChange?: (v: 'desktop'|'tablet'|'mobile') => void,
 * }} props
 */
export default function AlbumPreviewCanvasToolbar({
	previewViewport = 'desktop',
	onPreviewViewportChange,
}) {
	return (
		<div className="modula-album-takeover__canvas-toolbar">
			<div className="modula-album-takeover__canvas-toolbar-row">
				<div className="modula-album-takeover__canvas-toolbar-left">
					<span
						className="modula-album-takeover__canvas-toolbar-muted"
						aria-hidden="true"
					>
						{__('Add galleries — coming next', 'modula-pro')}
					</span>
				</div>
				<div className="modula-album-takeover__canvas-toolbar-right">
					<div
						className="modula-album-takeover__canvas-toolbar-viewport"
						role="group"
						aria-label={__('Preview viewport', 'modula-pro')}
					>
						{VIEWPORTS.map((vp) => {
							const isActive = previewViewport === vp.id;
							return (
								<IconButton
									key={vp.id}
									label={vp.label}
									className={
										isActive
											? 'modula-album-takeover__canvas-toolbar-viewport-btn is-active'
											: 'modula-album-takeover__canvas-toolbar-viewport-btn'
									}
									aria-pressed={isActive}
									onClick={() => {
										onPreviewViewportChange?.(vp.id);
									}}
								>
									<Icon icon={vp.icon} size={18} />
								</IconButton>
							);
						})}
					</div>
				</div>
			</div>
		</div>
	);
}
