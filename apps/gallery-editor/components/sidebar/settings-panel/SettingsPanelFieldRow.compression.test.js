/*
 * Seam: the Speed Up rows follow the Settings page's compression gate (editor
 * QA 2026-10-29, ticket 06). PHP localizes `compressionAvailable` from
 * `Modula_Settings::compression_available()`; where it is false the
 * compression selects are read-only (no reset either) and the help row leads
 * with "Not available on a local site.".
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import SettingsPanelFieldRow from './SettingsPanelFieldRow';
import SpeedupHelpBlurb from '../../upsell/SpeedupHelpBlurb';
import {
	isCompressionAvailable,
	isCompressionFieldUnavailable,
} from '../../../logic/compressionAvailability';

jest.mock('gallery-shared/preview', () => ({}));

// The editor-shell barrel pulls the whole takeover shell into jsdom; the row
// only needs these helpers and the admin-ui scope.
jest.mock('editor-shell', () => ({
	AdminUiScope: ({ children }) => children,
	fieldControlId: jest.requireActual('editor-shell/fields/fieldControlId')
		.fieldControlId,
	fieldRowLayout: jest.requireActual('editor-shell/sidebar/fieldRowLayout')
		.fieldRowLayout,
	hostRowReset: jest.requireActual(
		'editor-shell/sidebar/settingsPanelDependents'
	).hostRowReset,
}));

// The row's own job is the disabled flag; the select itself is FieldControl's.
jest.mock('../../field/FieldControl', () => ({
	__esModule: true,
	default: ({ disabled }) =>
		require('@wordpress/element').createElement('button', {
			type: 'button',
			className: 'test-field-control',
			disabled,
		}),
}));

// A stored value off the default, so the reset dot shows where it is allowed.
const mockStoredValue = 'lossy';

jest.mock('../../../form/GallerySettingsFormContext', () => ({
	useGallerySettingsFormBundle: () => ({
		form: {
			Field: ({ children }) =>
				children({ state: { value: mockStoredValue, meta: {} } }),
			setFieldValue: () => {},
		},
	}),
}));

window.IS_REACT_ACT_ENVIRONMENT = true;

const THUMBNAIL_FIELD = {
	groupedPath: 'performance.thumbnailOptimization',
	groupedKey: 'thumbnailOptimization',
	editorLabel: 'Thumbnail compression',
	schema: {
		type: 'string',
		enum: ['default', 'lossless', 'lossy', 'glossy', 'disabled'],
		default: 'default',
		editorRequiresExtensionEnabled: 'modula-speedup',
		editorRequiresCompression: true,
	},
	control: { kind: 'select' },
};

const LAZY_LOAD_FIELD = {
	groupedPath: 'performance.lazyLoad',
	groupedKey: 'lazyLoad',
	editorLabel: 'Load images as people scroll',
	schema: { type: 'string', default: 'default' },
	control: { kind: 'select' },
};

describe('Speed Up rows and the compression gate', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		delete window.modulaSettingsEditor;
	});

	function render(element, compressionAvailable) {
		// wp_localize_script sends booleans as '1' / ''.
		window.modulaSettingsEditor = {
			isPro: '1',
			compressionAvailable,
		};
		act(() => {
			root.render(element);
		});
		return mount;
	}

	function renderRow(field, compressionAvailable) {
		return render(
			createElement(SettingsPanelFieldRow, {
				groupKey: 'performance',
				field,
				writeValue: () => {},
			}),
			compressionAvailable
		);
	}

	it('disables a compression select and hides its reset on a local site', () => {
		const row = renderRow(THUMBNAIL_FIELD, '');

		expect(row.querySelector('.test-field-control').disabled).toBe(true);
		expect(
			row.querySelector('.modula-settings-editor__field-reset')
		).toBeNull();
	});

	it('leaves a compression select editable where compression runs', () => {
		const row = renderRow(THUMBNAIL_FIELD, '1');

		expect(row.querySelector('.test-field-control').disabled).toBe(false);
		expect(
			row.querySelector('.modula-settings-editor__field-reset')
		).not.toBeNull();
	});

	it('leaves settings without the compression flag editable on a local site', () => {
		const row = renderRow(LAZY_LOAD_FIELD, '');

		expect(row.querySelector('.test-field-control').disabled).toBe(false);
	});

	it('leads the help row with the Settings page note on a local site', () => {
		const note = render(createElement(SpeedupHelpBlurb), '').querySelector(
			'.modula-admin-icon-note'
		);

		expect(note.textContent.trim()).toBe('Not available on a local site.');
	});

	it('shows no note in the help row where compression runs', () => {
		const help = render(createElement(SpeedupHelpBlurb), '1');

		expect(help.querySelector('.modula-admin-icon-note')).toBeNull();
	});

	it('reads the localized flag as WordPress sends it', () => {
		expect(isCompressionAvailable({ compressionAvailable: '1' })).toBe(
			true
		);
		expect(isCompressionAvailable({ compressionAvailable: '' })).toBe(
			false
		);
		expect(isCompressionAvailable({ compressionAvailable: true })).toBe(
			true
		);
		expect(
			isCompressionFieldUnavailable(THUMBNAIL_FIELD.schema, {
				compressionAvailable: '',
			})
		).toBe(true);
		expect(
			isCompressionFieldUnavailable(LAZY_LOAD_FIELD.schema, {
				compressionAvailable: '',
			})
		).toBe(false);
	});
});
