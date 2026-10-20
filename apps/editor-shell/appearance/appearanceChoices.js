/**
 * The appearance preferences an editor offers, in menu order.
 */
import { __ } from '@wordpress/i18n';
import {
	APPEARANCE_DARK,
	APPEARANCE_LIGHT,
	APPEARANCE_SYSTEM,
} from './settingsEditorAppearance';

export const APPEARANCE_PREFERENCE_CHOICES = [
	{
		value: APPEARANCE_LIGHT,
		label: __('Light', 'modula-best-grid-gallery'),
	},
	{
		value: APPEARANCE_DARK,
		label: __('Dark', 'modula-best-grid-gallery'),
	},
	{
		value: APPEARANCE_SYSTEM,
		label: __('System', 'modula-best-grid-gallery'),
	},
];
