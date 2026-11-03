/*
 * Seam: the admin-ui Pagination as the Content page drives it (Content page
 * ticket 03). The page owns page and rows per page; Pagination reports
 * changes.
 *
 * @jest-environment jsdom
 */
// @wordpress/element does not re-export `act`; react is its dependency, not ours.
// eslint-disable-next-line import/no-extraneous-dependencies
import { act } from 'react';
import { createElement, createRoot } from '@wordpress/element';
import { Pagination } from './Pagination';
import { pageCountFor, paginationItems } from './paginationItems';

// Tells React this environment flushes updates inside act().
window.IS_REACT_ACT_ENVIRONMENT = true;

const noun = (count) => (1 === count ? 'gallery' : 'galleries');

describe('paginationItems', () => {
	it('shows every page up to seven', () => {
		expect(paginationItems(1, 1)).toEqual([1]);
		expect(paginationItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
	});

	it('collapses the far side near either end', () => {
		expect(paginationItems(1, 20)).toEqual([
			1,
			2,
			3,
			4,
			5,
			'ellipsis-end',
			20,
		]);
		expect(paginationItems(4, 20)).toEqual([
			1,
			2,
			3,
			4,
			5,
			'ellipsis-end',
			20,
		]);
		expect(paginationItems(17, 20)).toEqual([
			1,
			'ellipsis-start',
			16,
			17,
			18,
			19,
			20,
		]);
	});

	it('keeps the current page and its neighbours between two ellipses', () => {
		expect(paginationItems(10, 20)).toEqual([
			1,
			'ellipsis-start',
			9,
			10,
			11,
			'ellipsis-end',
			20,
		]);
	});

	it('always draws seven slots past seven pages', () => {
		for (let page = 1; page <= 12; page++) {
			expect(paginationItems(page, 12)).toHaveLength(7);
		}
	});

	it('counts at least one page', () => {
		expect(pageCountFor(0, 20)).toBe(1);
		expect(pageCountFor(33, 20)).toBe(2);
		expect(pageCountFor(40, 20)).toBe(2);
	});
});

describe('Pagination', () => {
	let mount;
	let root;

	beforeEach(() => {
		mount = document.createElement('div');
		document.body.appendChild(mount);
		root = createRoot(mount);
	});

	afterEach(() => {
		act(() => root.unmount());
		mount.remove();
	});

	function render(props) {
		act(() => {
			root.render(
				createElement(Pagination, {
					total: 33,
					page: 1,
					perPage: 20,
					noun,
					onPageChange: () => {},
					onPerPageChange: () => {},
					...props,
				})
			);
		});
	}

	function click(element) {
		act(() => {
			element.click();
		});
	}

	const range = () =>
		mount.querySelector('.modula-admin-pagination__range').textContent;
	const button = (name) =>
		mount.querySelector(`button[aria-label="${name}"]`);
	const pageLabels = () =>
		[
			...mount.querySelectorAll(
				'.modula-admin-pagination__page, .modula-admin-pagination__ellipsis'
			),
		].map((item) => item.getAttribute('aria-label') ?? item.textContent);

	describe('range text', () => {
		it('reads the shown rows of the total over several pages', () => {
			render({ page: 1 });
			expect(range()).toBe('1–20 of 33');

			render({ page: 2 });
			expect(range()).toBe('21–33 of 33');
		});

		it('reads the count and the noun on one page', () => {
			render({ total: 20 });
			expect(range()).toBe('20 galleries');

			render({ total: 1 });
			expect(range()).toBe('1 gallery');

			render({ total: 0 });
			expect(range()).toBe('0 galleries');
		});

		it('shows a page past the end as the last page', () => {
			render({ total: 33, page: 5 });

			expect(range()).toBe('21–33 of 33');
			expect(
				mount
					.querySelector('[aria-current="page"]')
					.getAttribute('aria-label')
			).toBe('Page 2');
		});
	});

	describe('page buttons', () => {
		it('labels each page and marks the current one', () => {
			render({ total: 100, page: 2, perPage: 20 });

			expect(pageLabels()).toEqual([
				'Page 1',
				'Page 2',
				'Page 3',
				'Page 4',
				'Page 5',
			]);
			expect(
				mount
					.querySelector('[aria-current="page"]')
					.getAttribute('aria-label')
			).toBe('Page 2');
			expect(mount.querySelector('nav').getAttribute('aria-label')).toBe(
				'Pagination'
			);
		});

		it('collapses a long range with an ellipsis', () => {
			render({ total: 400, page: 10, perPage: 20 });

			expect(pageLabels()).toEqual([
				'Page 1',
				'…',
				'Page 9',
				'Page 10',
				'Page 11',
				'…',
				'Page 20',
			]);
			expect(
				mount
					.querySelector('.modula-admin-pagination__ellipsis')
					.getAttribute('aria-hidden')
			).toBe('true');
		});

		it('reports the page chosen, and nothing for the current one', () => {
			const onPageChange = jest.fn();
			render({ total: 100, page: 2, onPageChange });

			click(button('Page 4'));
			click(button('Page 2'));

			expect(onPageChange.mock.calls).toEqual([[4]]);
		});
	});

	describe('previous and next', () => {
		it('step one page from the middle', () => {
			const onPageChange = jest.fn();
			render({ total: 100, page: 3, onPageChange });

			click(button('Previous page'));
			click(button('Next page'));

			expect(onPageChange.mock.calls).toEqual([[2], [4]]);
			expect(button('Previous page').getAttribute('aria-disabled')).toBe(
				'false'
			);
			expect(button('Next page').getAttribute('aria-disabled')).toBe(
				'false'
			);
		});

		it('are disabled at the ends and do nothing there', () => {
			const onPageChange = jest.fn();
			render({ total: 100, page: 1, onPageChange });

			expect(button('Previous page').getAttribute('aria-disabled')).toBe(
				'true'
			);
			click(button('Previous page'));

			render({ total: 100, page: 5, onPageChange });

			expect(button('Next page').getAttribute('aria-disabled')).toBe(
				'true'
			);
			click(button('Next page'));

			expect(onPageChange).not.toHaveBeenCalled();
		});

		it('are both disabled on a single page', () => {
			render({ total: 0 });

			expect(button('Previous page').getAttribute('aria-disabled')).toBe(
				'true'
			);
			expect(button('Next page').getAttribute('aria-disabled')).toBe(
				'true'
			);
			expect(pageLabels()).toEqual(['Page 1']);
		});
	});

	describe('rows per page', () => {
		const sizeTrigger = () =>
			mount.querySelector('.modula-admin-pagination__size');

		function choose(size) {
			click(sizeTrigger());
			const item = [
				...document.querySelectorAll('[role="menuitemradio"]'),
			].find((option) => option.textContent === String(size));
			click(item);
		}

		it('is a menu select named by the words around it', () => {
			render({ perPage: 20 });

			const trigger = sizeTrigger();
			expect(trigger.tagName).toBe('BUTTON');
			expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
			expect(
				trigger
					.getAttribute('aria-labelledby')
					.split(' ')
					.map((id) => document.getElementById(id).textContent)
			).toEqual(['Show', '20', 'per page']);
			expect(mount.querySelector('select')).toBeNull();

			click(trigger);

			const options = [
				...document.querySelectorAll('[role="menuitemradio"]'),
			];
			expect(options.map((option) => option.textContent)).toEqual([
				'10',
				'20',
				'30',
				'50',
				'100',
			]);
			expect(
				options
					.filter(
						(option) =>
							'true' === option.getAttribute('aria-checked')
					)
					.map((option) => option.textContent)
			).toEqual(['20']);
		});

		it('reports the new size, then page 1', () => {
			const calls = [];
			render({
				total: 100,
				page: 3,
				perPage: 20,
				onPerPageChange: (size) => calls.push(['perPage', size]),
				onPageChange: (page) => calls.push(['page', page]),
			});

			choose(50);

			expect(calls).toEqual([
				['perPage', 50],
				['page', 1],
			]);
		});

		it('reports only the size when already on page 1', () => {
			const calls = [];
			render({
				total: 100,
				page: 1,
				perPage: 20,
				onPerPageChange: (size) => calls.push(['perPage', size]),
				onPageChange: (page) => calls.push(['page', page]),
			});

			choose(10);

			expect(calls).toEqual([['perPage', 10]]);
		});

		it('reports nothing for the size already chosen', () => {
			const onPerPageChange = jest.fn();
			const onPageChange = jest.fn();
			render({ page: 2, onPerPageChange, onPageChange });

			choose(20);

			expect(onPerPageChange).not.toHaveBeenCalled();
			expect(onPageChange).not.toHaveBeenCalled();
		});
	});
});
