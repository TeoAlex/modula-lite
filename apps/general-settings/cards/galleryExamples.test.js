import {
	exampleAddress,
	exampleGalleryLink,
	siteAddress,
} from './galleryExamples';

describe('siteAddress', () => {
	it('shows the home URL without its scheme and trailing slash', () => {
		expect(siteAddress('https://example.com/')).toBe('example.com');
		expect(siteAddress('http://localhost:10003/blog/')).toBe(
			'localhost:10003/blog'
		);
	});
});

describe('exampleAddress', () => {
	it('shows the slug in a sample address on the site', () => {
		expect(
			exampleAddress(
				'example.com',
				'work',
				'modula-gallery',
				'wedding-day'
			)
		).toBe('example.com/work/wedding-day/');
	});

	it('falls back to the default slug when the field is empty', () => {
		expect(
			exampleAddress('example.com', '  ', 'modula-album', 'summer-2026')
		).toBe('example.com/modula-album/summer-2026/');
		expect(
			exampleAddress(
				'example.com',
				undefined,
				'modula-album',
				'summer-2026'
			)
		).toBe('example.com/modula-album/summer-2026/');
	});
});

describe('exampleGalleryLink', () => {
	it('shows the link parameter in a sample link on the site', () => {
		expect(exampleGalleryLink('example.com', 'gid')).toBe(
			'example.com/galleries/?gid=89'
		);
	});

	it('falls back to gallery_id when the field is empty', () => {
		expect(exampleGalleryLink('example.com', '')).toBe(
			'example.com/galleries/?gallery_id=89'
		);
	});
});
