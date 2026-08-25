/**
 * Milestone 1 — album preview canvas placeholder (live preview deferred).
 */
import { __ } from '@wordpress/i18n';

/**
 * @param {{ stackDepth?: number }} props
 */
export default function AlbumPreviewPlaceholder({ stackDepth = 0 }) {
	return (
		<div className="modula-album-takeover__preview-placeholder">
			<p className="modula-album-takeover__preview-placeholder-title">
				{__('Album preview', 'modula-pro')}
			</p>
			<p className="modula-album-takeover__preview-placeholder-message">
				{__('Add galleries and albums — coming next.', 'modula-pro')}
			</p>
			{stackDepth > 0 ? (
				<p className="modula-album-takeover__preview-placeholder-hint">
					{__(
						'Use the sidebar back control to return to category settings.',
						'modula-pro'
					)}
				</p>
			) : null}
		</div>
	);
}
