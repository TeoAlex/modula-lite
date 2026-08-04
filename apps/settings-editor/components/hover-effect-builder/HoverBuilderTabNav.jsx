import { __ } from '@wordpress/i18n';

/**
 * @param {{
 *   activeTab: 'presets' | 'customize',
 *   customizeTabEnabled: boolean,
 *   onSelectPresets: () => void,
 *   onSelectCustomize: () => void,
 * }} props
 */
export default function HoverBuilderTabNav({
	activeTab,
	customizeTabEnabled,
	onSelectPresets,
	onSelectCustomize,
}) {
	const isPresetsTab = activeTab === 'presets';
	const isCustomizeTab = activeTab === 'customize';

	return (
		<div
			className="modula-gallery-takeover__hover-builder-tabs"
			role="tablist"
			aria-label={__('Hover builder mode', 'modula-best-grid-gallery')}
		>
			<button
				type="button"
				role="tab"
				aria-selected={isPresetsTab}
				className={`modula-gallery-takeover__hover-builder-tab${
					isPresetsTab ? ' is-active' : ''
				}`}
				onClick={onSelectPresets}
			>
				{__('Presets', 'modula-best-grid-gallery')}
			</button>
			<button
				type="button"
				role="tab"
				aria-selected={isCustomizeTab}
				className={`modula-gallery-takeover__hover-builder-tab${
					isCustomizeTab ? ' is-active' : ''
				}`}
				onClick={onSelectCustomize}
				disabled={!customizeTabEnabled}
				title={
					!customizeTabEnabled
						? __(
								'Customize is available in Modula Pro.',
								'modula-best-grid-gallery'
							)
						: undefined
				}
			>
				<span
					className={`modula-gallery-takeover__hover-builder-tab-label-row${
						!customizeTabEnabled ? ' has-badge' : ''
					}`}
				>
					<span>{__('Customize', 'modula-best-grid-gallery')}</span>
					{!customizeTabEnabled ? (
						<span className="modula-gallery-takeover__hover-builder-inline-badge modula-gallery-takeover__hover-builder-inline-badge--pro">
							{__('Pro', 'modula-best-grid-gallery')}
						</span>
					) : null}
				</span>
			</button>
		</div>
	);
}
