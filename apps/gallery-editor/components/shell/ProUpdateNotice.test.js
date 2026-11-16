/*
 * Seam: the update prompt the gallery editor shows while Modula Pro is older
 * than the new editors need (spec decision 29): Pro's editor extensions did
 * not load, and the canvas says why.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import ProUpdateNotice from './ProUpdateNotice';

let mockConfig = {};
jest.mock('../../hooks/useModulaSettingsEditorConfig', () => ({
	useModulaSettingsEditorConfig: () => mockConfig,
}));
jest.mock('admin-ui', () => {
	const { createElement: h } = jest.requireActual('@wordpress/element');
	return {
		Notice: ({ children, role }) => h('div', { role }, children),
	};
});
window.IS_REACT_ACT_ENVIRONMENT = true;

function render() {
	const container = document.createElement('div');
	const root = createRoot(container);
	act(() => root.render(createElement(ProUpdateNotice)));
	return { container, close: () => act(() => root.unmount()) };
}

describe('ProUpdateNotice', () => {
	it('shows the server update prompt, link included, while Pro is too old', () => {
		mockConfig = {
			proUpdateNotice:
				'Modula 3.0.21 requires Modula Pro 3.0.24 or newer. You have Modula Pro 3.0.23. Please <a href="https://example.test/wp-admin/plugins.php">update Modula Pro</a>.',
		};
		const view = render();

		expect(view.container.textContent).toContain(
			'requires Modula Pro 3.0.24 or newer'
		);
		expect(view.container.querySelector('a').getAttribute('href')).toBe(
			'https://example.test/wp-admin/plugins.php'
		);
		view.close();
	});

	it('shows nothing otherwise', () => {
		mockConfig = { proUpdateNotice: '' };
		const view = render();

		expect(view.container.textContent).toBe('');
		view.close();
	});
});
