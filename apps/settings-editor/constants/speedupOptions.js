/**
 * Labels aligned with Modula Pro Speed Up (`includes/extensions/speedup/admin/class-settings.php`).
 * Values are stored in post meta as strings (v2 performance.*Optimization).
 */

import { __ } from '@wordpress/i18n';

/** @type {Record<string, string>} */
export const ENABLE_OPTIMIZATION_LABELS = {
	default: __('Default', 'modula-best-grid-gallery'),
	enabled: __('Enabled', 'modula-best-grid-gallery'),
	disabled: __('Disabled', 'modula-best-grid-gallery'),
};

/** @type {Record<string, string>} */
export const COMPRESSION_LEVEL_LABELS = {
	default: __('Default', 'modula-best-grid-gallery'),
	lossless: __('Lossless compression', 'modula-best-grid-gallery'),
	lossy: __('Lossy compression', 'modula-best-grid-gallery'),
	glossy: __('Glossy compression', 'modula-best-grid-gallery'),
	disabled: __('Disable compression', 'modula-best-grid-gallery'),
};
