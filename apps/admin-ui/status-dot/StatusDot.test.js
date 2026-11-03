/*
 * Seam: the status dot a Status cell draws (Content page ticket 02).
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { StatusDot } from './StatusDot';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

describe('StatusDot', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
	});

	function render(props) {
		act(() => {
			root.render(createElement(StatusDot, props));
		});
		return mount.querySelector('.modula-admin-status-dot');
	}

	it.each(['publish', 'draft', 'private', 'trash'])(
		'draws the %s variant with its label',
		(status) => {
			const dot = render({ status, label: 'Label' });

			expect(dot.classList.contains(`is-${status}`)).toBe(true);
			expect(
				dot.querySelector('.modula-admin-status-dot__label').textContent
			).toBe('Label');
			expect(
				dot
					.querySelector('.modula-admin-status-dot__dot')
					.getAttribute('aria-hidden')
			).toBe('true');
		}
	);

	it('draws the neutral dot for a status it does not know', () => {
		const dot = render({ status: 'future', label: 'Scheduled' });

		expect(dot.className).toBe('modula-admin-status-dot');
	});

	it('adds the hint line only when given', () => {
		expect(
			render({ status: 'publish', label: 'Published' }).querySelector(
				'.modula-admin-status-dot__hint'
			)
		).toBeNull();

		const dot = render({
			status: 'publish',
			label: 'Published',
			hint: 'Password',
		});

		expect(
			dot.querySelector('.modula-admin-status-dot__hint').textContent
		).toBe('Password');
	});

	it('draws only the dot without a label', () => {
		const dot = render({ status: 'draft' });

		expect(dot.querySelector('.modula-admin-status-dot__label')).toBeNull();
		expect(dot.textContent).toBe('');
	});
});
