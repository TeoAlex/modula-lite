/**
 * Seam: URL hash while a deeplink-enabled lightbox is open and after it closes.
 *
 * @jest-environment jsdom
 */

import {
	clearDeeplinkHashAfterClose,
	syncDeeplinkHashToSlide,
} from './modulaDeeplinkHashSync';

const fakeFancybox = ({ hashSlug, pageIndex = 0, slides = [] }) => ({
	getOptions: () => ({ Hash: hashSlug ? { slug: hashSlug } : false }),
	getCarousel: () => ({ getPageIndex: () => pageIndex }),
	modulaSlideSources: slides,
});

const setHash = (hash) =>
	window.history.replaceState(null, '', `/page/${hash}`);

describe('syncDeeplinkHashToSlide', () => {
	it('writes the current slide full-gallery hash after the Hash plugin', async () => {
		// The Hash plugin wrote the filtered index (1st of the visible slides).
		setHash('#modulagallery-25-1');
		syncDeeplinkHashToSlide(
			fakeFancybox({
				hashSlug: 'modulagallery-25',
				pageIndex: 1,
				slides: [
					{ modulaDeeplinkHash: '#modulagallery-25-2' },
					{ modulaDeeplinkHash: '#modulagallery-25-4' },
				],
			})
		);
		expect(window.location.hash).toBe('#modulagallery-25-1');
		await Promise.resolve();
		expect(window.location.hash).toBe('#modulagallery-25-4');
	});

	it('leaves the URL alone when Hash sync is off', async () => {
		setHash('#!layout');
		syncDeeplinkHashToSlide(
			fakeFancybox({
				slides: [{ modulaDeeplinkHash: '#modulagallery-25-2' }],
			})
		);
		await Promise.resolve();
		expect(window.location.hash).toBe('#!layout');
	});
});

describe('clearDeeplinkHashAfterClose', () => {
	it("removes this gallery's deeplink", () => {
		setHash('#modulagallery-25-2');
		clearDeeplinkHashAfterClose(
			fakeFancybox({ hashSlug: 'modulagallery-25' })
		);
		expect(window.location.hash).toBe('');
		expect(window.location.pathname).toBe('/page/');
	});

	it('keeps other hashes', () => {
		for (const hash of ['#modulagallery-26-2', '#jtg-filter-Nor']) {
			setHash(hash);
			clearDeeplinkHashAfterClose(
				fakeFancybox({ hashSlug: 'modulagallery-25' })
			);
			expect(window.location.hash).toBe(hash);
		}
	});
});
