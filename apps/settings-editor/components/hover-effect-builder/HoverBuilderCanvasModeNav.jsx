import { __ } from '@wordpress/i18n';

/**
 * Build / Preview canvas toggle — same tab chrome as Presets / Customize.
 *
 * @param {{
 *   buildMode: boolean,
 *   previewMode: boolean,
 *   setBuilderViewMode: (mode: 'build' | 'preview') => void,
 * }} props
 */
export default function HoverBuilderCanvasModeNav({
	buildMode,
	previewMode,
	setBuilderViewMode,
}) {
	return (
		<div
			className="modula-gallery-takeover__hover-builder-tabs modula-gallery-takeover__hover-builder-tabs--canvas"
			role="tablist"
			aria-label={__(
				'Build or preview hover on the sample tile',
				'modula-best-grid-gallery'
			)}
		>
			<button
				type="button"
				role="tab"
				aria-selected={buildMode}
				className={`modula-gallery-takeover__hover-builder-tab${
					buildMode ? ' is-active' : ''
				}`}
				onClick={() => setBuilderViewMode('build')}
			>
				{__('Build', 'modula-best-grid-gallery')}
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={previewMode}
				className={`modula-gallery-takeover__hover-builder-tab${
					previewMode ? ' is-active' : ''
				}`}
				onClick={() => setBuilderViewMode('preview')}
			>
				{__('Preview', 'modula-best-grid-gallery')}
			</button>
		</div>
	);
}
