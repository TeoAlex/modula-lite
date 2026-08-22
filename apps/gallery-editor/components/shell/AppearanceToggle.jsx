/**
 * Toggle light / dark appearance (takeover top bar + metabox header).
 */
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { Circle, Path, SVG } from '@wordpress/primitives';
import { useSettingsEditorAppearance } from '../../context/SettingsEditorAppearanceContext';
import { APPEARANCE_DARK } from '../../constants/settingsEditorAppearance';

const ICON_SIZE = 16;

const strokeProps = {
	fill: 'none',
	stroke: 'currentColor',
	strokeWidth: '1.75',
	strokeLinecap: 'round',
	strokeLinejoin: 'round',
};

const iconSun = (
	<SVG
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 24 24"
		{...strokeProps}
	>
		<Circle cx="12" cy="12" r="3.75" fill="none" />
		<Path
			d="M12 3.25v2.25M12 18.5v2.25M3.25 12h2.25M18.5 12h2.25M6.05 6.05l1.6 1.6M16.35 16.35l1.6 1.6M6.05 17.95l1.6-1.6M16.35 7.65l1.6-1.6"
			fill="none"
		/>
	</SVG>
);

const iconMoon = (
	<SVG
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 24 24"
		{...strokeProps}
	>
		<Path
			d="M17.4 15.15A7.15 7.15 0 0 1 8.85 6.6 7.5 7.5 0 1 0 17.4 15.15Z"
			fill="none"
		/>
	</SVG>
);

/**
 * @param {Object}  props
 * @param {'topbar' | 'metabox' | 'sidebar-footer'} [props.variant]
 */
export default function AppearanceToggle({ variant = 'topbar' }) {
	const { appearance, toggleAppearance } = useSettingsEditorAppearance();
	const isDark = appearance === APPEARANCE_DARK;
	const label = isDark
		? __('Switch to light mode', 'modula-best-grid-gallery')
		: __('Switch to dark mode', 'modula-best-grid-gallery');

	const icon = isDark ? iconSun : iconMoon;

	if (variant === 'metabox') {
		return (
			<Button
				type="button"
				variant="secondary"
				size="small"
				icon={icon}
				iconSize={ICON_SIZE}
				onClick={toggleAppearance}
				aria-pressed={isDark}
				aria-label={label}
				className="modula-settings-editor__appearance-toggle modula-settings-editor__appearance-toggle--metabox"
			>
				<span className="modula-settings-editor__appearance-toggle-label">
					{isDark
						? __('Light', 'modula-best-grid-gallery')
						: __('Dark', 'modula-best-grid-gallery')}
				</span>
			</Button>
		);
	}

	if (variant === 'sidebar-footer') {
		return (
			<Button
				type="button"
				variant="tertiary"
				icon={icon}
				iconSize={ICON_SIZE}
				className="modula-gallery-takeover__sidebar-save-footer__icon-btn modula-settings-editor__appearance-toggle modula-settings-editor__appearance-toggle--sidebar-footer"
				onClick={toggleAppearance}
				aria-pressed={isDark}
				label={label}
			/>
		);
	}

	return (
		<Button
			type="button"
			variant="tertiary"
			icon={icon}
			iconSize={ICON_SIZE}
			className="modula-gallery-takeover__topbar-icon-btn modula-settings-editor__appearance-toggle modula-settings-editor__appearance-toggle--topbar"
			onClick={toggleAppearance}
			aria-pressed={isDark}
			label={label}
		/>
	);
}
