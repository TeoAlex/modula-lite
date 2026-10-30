/**
 * Seam: the content sections (the tabs under the Content header) and the
 * header's New buttons, from the page bootstrap and the listing's section
 * counts (content-page ticket 06).
 *
 * @jest-environment node
 */

import {
	getContentSections,
	getHeaderCreateActions,
	getSectionUpsell,
	resolveContentSection,
} from './contentSections';

const COUNTS = { all: 33, galleries: 30, albums: 3, proofing: 2 };

const PRO = {
	isPro: true,
	hasAlbums: true,
	presetsUrl: 'edit.php?post_type=modula-defaults',
	presetsCount: 4,
	licensesUrl: 'edit.php?post_type=modula-image-license',
	licensesCount: 2,
};

const LITE = {
	isPro: false,
	hasAlbums: false,
	presetsUrl: '',
	presetsCount: 0,
	licensesUrl: '',
	licensesCount: 0,
};

/**
 * @param {import('./contentSections').ContentSection[]} sections
 * @return {string[]} Slugs in order.
 */
function slugs(sections) {
	return sections.map((section) => section.slug);
}

describe('getContentSections', () => {
	it('Pro: six sections with their counts; Presets and Licenses link to the Pro screens', () => {
		const sections = getContentSections(PRO, COUNTS);

		expect(sections).toEqual([
			{ slug: 'all', label: 'All', count: 33, upsell: false, href: '' },
			{
				slug: 'galleries',
				label: 'Galleries',
				count: 30,
				upsell: false,
				href: '',
			},
			{
				slug: 'albums',
				label: 'Albums',
				count: 3,
				upsell: false,
				href: '',
			},
			{
				slug: 'proofing',
				label: 'Proofing',
				count: 2,
				upsell: false,
				href: '',
			},
			{
				slug: 'presets',
				label: 'Presets',
				count: 4,
				upsell: false,
				href: 'edit.php?post_type=modula-defaults',
			},
			{
				slug: 'licenses',
				label: 'Licenses',
				count: 2,
				upsell: false,
				href: 'edit.php?post_type=modula-image-license',
			},
		]);
	});

	it('Pro without the album CPT hides Albums', () => {
		expect(
			slugs(getContentSections({ ...PRO, hasAlbums: false }, COUNTS))
		).toEqual(['all', 'galleries', 'proofing', 'presets', 'licenses']);
	});

	it('Pro hides Presets and Licenses when their screen is unavailable', () => {
		expect(
			slugs(
				getContentSections(
					{ ...PRO, presetsUrl: '', licensesUrl: '' },
					COUNTS
				)
			)
		).toEqual(['all', 'galleries', 'albums', 'proofing']);
	});

	it('Lite: Albums, Proofing, Presets and Licenses are upsells without counts', () => {
		const sections = getContentSections(LITE, {
			...COUNTS,
			all: 30,
			albums: 0,
		});

		expect(slugs(sections)).toEqual([
			'all',
			'galleries',
			'albums',
			'proofing',
			'presets',
			'licenses',
		]);
		expect(sections.map((section) => section.upsell)).toEqual([
			false,
			false,
			true,
			true,
			true,
			true,
		]);
		expect(sections.map((section) => section.count)).toEqual([
			30,
			30,
			null,
			null,
			null,
			null,
		]);
		expect(sections.every((section) => '' === section.href)).toBe(true);
	});

	it('shows no counts until the listing has answered', () => {
		expect(
			getContentSections(PRO, null).map((section) => section.count)
		).toEqual([null, null, null, null, 4, 2]);
	});
});

describe('resolveContentSection', () => {
	const pro = getContentSections(PRO, COUNTS);

	it('keeps a section the page shows', () => {
		expect(resolveContentSection('albums', pro)).toBe('albums');
		expect(resolveContentSection('proofing', pro)).toBe('proofing');
	});

	it('falls back to All for a missing, linked or unknown section', () => {
		expect(resolveContentSection(undefined, pro)).toBe('all');
		expect(resolveContentSection('presets', pro)).toBe('all');
		expect(resolveContentSection('store', pro)).toBe('all');
		expect(
			resolveContentSection(
				'albums',
				getContentSections({ ...PRO, hasAlbums: false }, COUNTS)
			)
		).toBe('all');
	});

	it('Lite: a saved Pro section never reopens as a list', () => {
		const lite = getContentSections(LITE, COUNTS);
		expect(resolveContentSection('proofing', lite)).toBe('all');
		expect(resolveContentSection('galleries', lite)).toBe('galleries');
	});
});

describe('getSectionUpsell', () => {
	it.each([
		['albums', 'Trio', 'Group your galleries into albums'],
		['proofing', 'Business', 'Let clients pick their favorite photos'],
		['presets', 'Business', 'Start every gallery from saved settings'],
		['licenses', 'Trio', 'Sell licenses for your photos'],
	])('%s: the design copy and plan', (slug, plan, title) => {
		const upsell = getSectionUpsell(slug, 'https://example.test/img/');

		expect(upsell.plan).toBe(plan);
		expect(upsell.title).toBe(title);
		expect(upsell.benefits).toHaveLength(4);
		expect(upsell.images).toHaveLength(3);
		expect(
			upsell.images.every((image) =>
				image.src.startsWith('https://example.test/img/')
			)
		).toBe(true);
	});

	it('Proofing marks the client picks', () => {
		expect(
			getSectionUpsell('proofing', '').images.map((image) =>
				Boolean(image.picked)
			)
		).toEqual([true, false, true]);
	});

	it('has none for a list section', () => {
		expect(getSectionUpsell('galleries', '')).toBeNull();
		expect(getSectionUpsell('unknown', '')).toBeNull();
	});
});

describe('getHeaderCreateActions', () => {
	const pro = {
		isPro: true,
		postNewUrl: 'post-new.php?post_type=modula-gallery',
		canCreateAlbum: true,
		newAlbumUrl: 'post-new.php?post_type=modula-album',
	};
	const lite = {
		isPro: false,
		postNewUrl: 'post-new.php?post_type=modula-gallery',
		canCreateAlbum: false,
		newAlbumUrl: '',
	};

	it('All and Galleries offer New album and New gallery', () => {
		expect(getHeaderCreateActions('all', pro)).toEqual({
			gallery: true,
			album: 'create',
		});
		expect(getHeaderCreateActions('galleries', pro)).toEqual({
			gallery: true,
			album: 'create',
		});
	});

	it('Albums offers New album only; Proofing neither', () => {
		expect(getHeaderCreateActions('albums', pro)).toEqual({
			gallery: false,
			album: 'create',
		});
		expect(getHeaderCreateActions('proofing', pro)).toEqual({
			gallery: false,
			album: null,
		});
	});

	it('Pro without the right to create albums has no New album', () => {
		expect(
			getHeaderCreateActions('all', { ...pro, canCreateAlbum: false })
		).toEqual({ gallery: true, album: null });
	});

	it('Lite: New album is the Albums upsell; the upsell sections offer nothing', () => {
		expect(getHeaderCreateActions('all', lite)).toEqual({
			gallery: true,
			album: 'upsell',
		});
		expect(getHeaderCreateActions('albums', lite)).toEqual({
			gallery: false,
			album: null,
		});
		expect(getHeaderCreateActions('presets', lite)).toEqual({
			gallery: false,
			album: null,
		});
	});

	it('no New gallery without the create URL', () => {
		expect(
			getHeaderCreateActions('all', { ...lite, postNewUrl: '' }).gallery
		).toBe(false);
	});
});
