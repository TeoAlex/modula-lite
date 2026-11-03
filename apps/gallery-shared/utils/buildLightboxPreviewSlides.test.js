/*
 * Seam: the lightbox caption's description is caption HTML, as on grid tiles
 * and the classic lightbox (`data-caption`); the title stays escaped.
 *
 * @jest-environment jsdom
 */
import {
	buildLightboxPreviewCaption,
	buildLightboxPreviewSlides,
} from './buildLightboxPreviewSlides';
import { collectGalleryImageRowsForLightboxPreview } from './collectGalleryImageRowsForLightboxPreview';

const SHOW_BOTH = { showTitle: '1', showCaption: '1' };

describe('buildLightboxPreviewCaption', () => {
	it('keeps the links of a linked description', () => {
		const caption = buildLightboxPreviewCaption(
			{
				title: 'Sea',
				description:
					'Photo by <a href="https://unsplash.com/@x" target="_blank">Name</a>',
			},
			SHOW_BOTH
		);
		expect(caption).toBe(
			'<span class="modula-caption-title">Sea</span><br>' +
				'<span class="modula-caption-description">Photo by <a href="https://unsplash.com/@x" target="_blank">Name</a></span>'
		);
	});

	it('drops script and event handlers from the description', () => {
		const caption = buildLightboxPreviewCaption(
			{
				description:
					'Hi<script>window.pwned = 1</script><img src="x" onerror="window.pwned = 1">',
			},
			SHOW_BOTH
		);
		expect(caption).not.toMatch(/<script/i);
		expect(caption).not.toMatch(/onerror/i);
		expect(caption).toContain('Hi');
	});

	it('escapes the title', () => {
		const caption = buildLightboxPreviewCaption(
			{ title: '<b>Sea</b> & "sky"' },
			SHOW_BOTH
		);
		expect(caption).toBe(
			'<span class="modula-caption-title">&lt;b&gt;Sea&lt;/b&gt; &amp; &quot;sky&quot;</span>'
		);
	});
});

/*
 * Seam: the editor's lightbox preview adds the EXIF lines the visitor gets
 * from Pro (`modula_build_exif_caption_html()`), from the current settings.
 */
describe('buildLightboxPreviewSlides EXIF', () => {
	const ICONS = {
		exif_camera: '<svg id="camera"></svg>',
		exif_lens: '<svg id="lens"></svg>',
		exif_focal_length: '<svg id="eye"></svg>',
		exif_shutter_speed: '<svg id="shutter"></svg>',
		exif_aperture: '<svg id="aperture"></svg>',
		exif_iso: '<svg id="iso"></svg>',
		exif_date: '<svg id="calendar"></svg>',
	};
	const ALL_FIELDS_ON = {
		enableExif: true,
		exifCamera: true,
		exifLens: true,
		exifShutterSpeed: true,
		exifAperture: true,
		exifFocalLength: true,
		exifIso: true,
		exifDate: true,
	};
	const ITEM = {
		id: 7,
		url: 'https://example.test/sea.jpg',
		description: 'Bye world',
		exif_camera: 'Canon EOS R5',
		exif_lens: 'RF 24-70mm',
		exif_focal_length: '50mm',
		exif_shutter_speed: '1/250',
		exif_aperture: 'f/2.8',
		exif_iso: '400',
		exif_date: '12 Mar 2024',
	};

	/**
	 * @param {Object} item
	 * @param {Object} exif
	 * @param {Object} [icons]
	 * @return {string} The first slide's caption.
	 */
	function captionFor(item, exif, icons = ICONS) {
		const rows = collectGalleryImageRowsForLightboxPreview([item]);
		const slides = buildLightboxPreviewSlides(
			rows,
			{ lightbox: { showCaption: '1' }, exif },
			{ exifIcons: icons }
		);
		return slides[0].opts.caption;
	}

	it('appends every EXIF line after the caption, in the visitor order', () => {
		expect(captionFor(ITEM, ALL_FIELDS_ON)).toBe(
			'<span class="modula-caption-description">Bye world</span>' +
				'<div class="modula-exif"><svg id="camera"></svg><span>Canon EOS R5</span></div>' +
				'<div class="modula-exif"><svg id="lens"></svg><span>RF 24-70mm</span></div>' +
				'<div class="modula-exif"><svg id="eye"></svg><span>50mm</span></div>' +
				'<div class="modula-exif"><svg id="shutter"></svg><span>1/250</span></div>' +
				'<div class="modula-exif"><svg id="aperture"></svg><span>f/2.8</span></div>' +
				'<div class="modula-exif"><svg id="iso"></svg><span>400</span></div>' +
				'<div class="modula-exif"><svg id="calendar"></svg><span>12 Mar 2024</span></div>'
		);
	});

	it('shows nothing while Show shooting data is off', () => {
		expect(captionFor(ITEM, { ...ALL_FIELDS_ON, enableExif: false })).toBe(
			'<span class="modula-caption-description">Bye world</span>'
		);
	});

	it('shows nothing without the EXIF extension icons', () => {
		expect(captionFor(ITEM, ALL_FIELDS_ON, null)).toBe(
			'<span class="modula-caption-description">Bye world</span>'
		);
	});

	it('leaves out fields that are off or hold no data', () => {
		const caption = captionFor(
			{
				...ITEM,
				exif_lens: 'N/A',
				exif_shutter_speed: 'sec',
				exif_date: '0',
				exif_iso: '',
			},
			{ ...ALL_FIELDS_ON, exifAperture: false }
		);
		expect(caption).toBe(
			'<span class="modula-caption-description">Bye world</span>' +
				'<div class="modula-exif"><svg id="camera"></svg><span>Canon EOS R5</span></div>' +
				'<div class="modula-exif"><svg id="eye"></svg><span>50mm</span></div>'
		);
	});

	it('shows EXIF alone when the caption is hidden, and escapes values', () => {
		const rows = collectGalleryImageRowsForLightboxPreview([
			{ ...ITEM, exif_camera: '<b>Nikon</b> & "Z"' },
		]);
		const slides = buildLightboxPreviewSlides(
			rows,
			{
				lightbox: { showCaption: '0' },
				exif: { enableExif: true, exifCamera: true },
			},
			{ exifIcons: ICONS }
		);
		expect(slides[0].opts.caption).toBe(
			'<div class="modula-exif"><svg id="camera"></svg><span>&lt;b&gt;Nikon&lt;/b&gt; &amp; &quot;Z&quot;</span></div>'
		);
	});
});
