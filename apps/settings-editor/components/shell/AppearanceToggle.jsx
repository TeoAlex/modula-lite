/**
 * Toggle light / dark appearance (takeover top bar + metabox header).
 */
import { __ } from '@wordpress/i18n';
import { Button } from '@wordpress/components';
import { useSettingsEditorAppearance } from '../../context/SettingsEditorAppearanceContext';
import { APPEARANCE_DARK } from '../../constants/settingsEditorAppearance';

/** @param {{ size?: number }} props */
function IconSun({ size = 20 }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M12 4a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0V5a1 1 0 0 1 1-1Zm0 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 4a1 1 0 0 1 1 1v2a1 1 0 1 1-2 0v-2a1 1 0 0 1 1-1ZM4 12a1 1 0 0 1 1-1h2a1 1 0 1 1 0 2H5a1 1 0 0 1-1-1Zm14 0a1 1 0 0 1 1-1h2a1 1 0 1 1 0 2h-2a1 1 0 0 1-1-1ZM6.34 6.34a1 1 0 0 1 1.41 0l1.42 1.42a1 1 0 1 1-1.41 1.41L6.34 7.76a1 1 0 0 1 0-1.42Zm11.32 11.32a1 1 0 0 1 1.41 0l1.42 1.42a1 1 0 0 1-1.41 1.41l-1.42-1.42a1 1 0 0 1 0-1.41ZM17.66 6.34a1 1 0 0 1 0 1.41l-1.42 1.42a1 1 0 1 1-1.41-1.41l1.42-1.42a1 1 0 0 1 1.41 0ZM7.76 16.24a1 1 0 0 1 0 1.41l-1.42 1.42a1 1 0 1 1-1.41-1.41l1.42-1.42a1 1 0 0 1 1.41 0Z" />
		</svg>
	);
}

/** @param {{ size?: number }} props */
function IconMoon({ size = 20 }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M13.5 3a1 1 0 0 1 .93.64 7.5 7.5 0 0 0 9.43 9.43 1 1 0 0 1 .64.93v.5A9.5 9.5 0 1 1 13 3.5v-.5a1 1 0 0 1 .5-.5Z" />
		</svg>
	);
}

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

	const icon = isDark ? <IconSun /> : <IconMoon />;

	if (variant === 'metabox') {
		return (
			<Button
				type="button"
				variant="secondary"
				size="small"
				onClick={toggleAppearance}
				aria-pressed={isDark}
				aria-label={label}
				className="modula-settings-editor__appearance-toggle modula-settings-editor__appearance-toggle--metabox"
			>
				<span
					className="modula-settings-editor__appearance-toggle-icon"
					aria-hidden="true"
				>
					{icon}
				</span>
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
				className="modula-gallery-takeover__sidebar-save-footer__icon-btn modula-settings-editor__appearance-toggle modula-settings-editor__appearance-toggle--sidebar-footer"
				onClick={toggleAppearance}
				aria-pressed={isDark}
				label={label}
			>
				{icon}
			</Button>
		);
	}

	return (
		<Button
			type="button"
			variant="tertiary"
			className="modula-gallery-takeover__topbar-icon-btn modula-settings-editor__appearance-toggle modula-settings-editor__appearance-toggle--topbar"
			onClick={toggleAppearance}
			aria-pressed={isDark}
			label={label}
		>
			{icon}
		</Button>
	);
}
