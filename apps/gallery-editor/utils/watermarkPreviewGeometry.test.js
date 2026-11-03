import {
	imageContentRect,
	layoutImageWatermark,
	layoutTextWatermark,
	parseWatermarkColor,
	placeWatermarkBox,
	resolveWatermarkPreviewMark,
	sourceFrameRect,
	watermarkPxForWidth,
} from './watermarkPreviewGeometry';

const TEXT_GROUP = {
	enableWatermark: true,
	customSettingsWatermark: true,
	watermarkType: 'text',
	watermarkText: ' <b>© Studio</b> ',
	watermarkTextSizeShare: 4,
	watermarkTextColor: '#f80',
	watermarkOpacity: 80,
	watermarkPosition: 'bottom_right',
	watermarkMarginShare: 1,
	watermarkImage: 0,
	watermarkImageDimensionWidth: 100,
	watermarkImageDimensionHeight: 0,
};

const GLOBAL = {
	watermark_type: 'image',
	watermark_image: 42,
	watermark_position: 'top_left',
	watermark_margin: 10,
	watermark_opacity: 60,
	watermark_image_dimension_width: 100,
	watermark_image_dimension_height: 0,
};

describe('resolveWatermarkPreviewMark', () => {
	it('draws nothing while watermarking is off', () => {
		expect(
			resolveWatermarkPreviewMark(
				{ ...TEXT_GROUP, enableWatermark: false },
				GLOBAL
			)
		).toBeNull();
	});

	it('draws nothing for type None, empty text or a missing image', () => {
		expect(
			resolveWatermarkPreviewMark(
				{ ...TEXT_GROUP, watermarkType: 'none' },
				GLOBAL
			)
		).toBeNull();
		expect(
			resolveWatermarkPreviewMark(
				{ ...TEXT_GROUP, watermarkText: '  <i></i> ' },
				GLOBAL
			)
		).toBeNull();
		expect(
			resolveWatermarkPreviewMark(
				{ ...TEXT_GROUP, watermarkType: 'image' },
				GLOBAL
			)
		).toBeNull();
	});

	it("uses the gallery's text with Override on, as Pro burns it", () => {
		expect(resolveWatermarkPreviewMark(TEXT_GROUP, GLOBAL)).toEqual({
			type: 'text',
			text: '© Studio',
			color: '#FF8800',
			opacity: 0.8,
			position: 'bottom_right',
			textSizeShare: 4,
			margin: { share: 1 },
		});
	});

	it('uses the global image with Override off (margin in px)', () => {
		expect(
			resolveWatermarkPreviewMark(
				{ ...TEXT_GROUP, customSettingsWatermark: false },
				GLOBAL
			)
		).toEqual({
			type: 'image',
			imageId: 42,
			opacity: 0.6,
			position: 'top_left',
			margin: { px: 10 },
			dimensionWidth: 100,
			dimensionHeight: 0,
		});
	});

	it('draws nothing with Override off and no global image', () => {
		const off = { ...TEXT_GROUP, customSettingsWatermark: false };
		expect(resolveWatermarkPreviewMark(off, null)).toBeNull();
		expect(
			resolveWatermarkPreviewMark(off, { ...GLOBAL, watermark_image: 0 })
		).toBeNull();
	});
});

describe('parseWatermarkColor', () => {
	it("reads the colour picker's rgba() like Pro's parse_text_color", () => {
		expect(parseWatermarkColor('rgba(194,37,92,1)')).toEqual({
			hex: '#C2255C',
			alpha: 1,
		});
		expect(parseWatermarkColor('rgba(194, 37, 92, 0.5)')).toEqual({
			hex: '#C2255C',
			alpha: 0.5,
		});
		expect(parseWatermarkColor('rgb(10 20 30 / 40%)')).toEqual({
			hex: '#0A141E',
			alpha: 0.4,
		});
	});

	it('reads #RGB, #RRGGBB and #RRGGBBAA', () => {
		expect(parseWatermarkColor('#abc')).toEqual({
			hex: '#AABBCC',
			alpha: 1,
		});
		expect(parseWatermarkColor('123456')).toEqual({
			hex: '#123456',
			alpha: 1,
		});
		expect(parseWatermarkColor('#C2255C80')).toEqual({
			hex: '#C2255C',
			alpha: 128 / 255,
		});
	});

	it('falls back to opaque white like Pro', () => {
		const white = { hex: '#FFFFFF', alpha: 1 };
		expect(parseWatermarkColor('not a colour')).toEqual(white);
		expect(parseWatermarkColor('')).toEqual(white);
		expect(parseWatermarkColor(undefined)).toEqual(white);
	});

	it("multiplies the mark's opacity by the colour's alpha", () => {
		const mark = resolveWatermarkPreviewMark(
			{ ...TEXT_GROUP, watermarkTextColor: 'rgba(194,37,92,0.5)' },
			GLOBAL
		);
		expect(mark.color).toBe('#C2255C');
		expect(mark.opacity).toBeCloseTo(0.4);
	});
});

describe('watermarkPxForWidth', () => {
	it('matches Watermark_Scale::px_for_width', () => {
		expect(watermarkPxForWidth(1.8, 3000)).toBe(54);
		expect(watermarkPxForWidth(1.8, 300)).toBe(5);
		expect(watermarkPxForWidth(0.5, 10)).toBe(1);
		expect(watermarkPxForWidth(0, 3000)).toBe(0);
	});
});

describe('placeWatermarkBox', () => {
	const place = (position) =>
		placeWatermarkBox(position, 10, 1000, 600, 200, 50);

	it.each([
		['top_left', { x: 10, y: 10 }],
		['top_center', { x: 400, y: 10 }],
		['top_right', { x: 790, y: 10 }],
		['middle_left', { x: 10, y: 275 }],
		['center', { x: 400, y: 275 }],
		['middle_right', { x: 790, y: 275 }],
		['bottom_left', { x: 10, y: 540 }],
		['bottom_center', { x: 400, y: 540 }],
		['bottom_right', { x: 790, y: 540 }],
		['nowhere', { x: 10, y: 10 }],
	])('%s', (position, expected) => {
		expect(place(position)).toEqual(expected);
	});
});

describe('layoutTextWatermark', () => {
	const mark = resolveWatermarkPreviewMark(TEXT_GROUP, null);
	// Ink of a ~5 em wide string at size s: 0.72 em tall capitals.
	const measure = (s) => ({
		left: 0.01 * s,
		right: 4.99 * s,
		ascent: 0.72 * s,
		descent: 0,
	});

	it('places the GD ink box with its baseline on the box bottom', () => {
		const layout = layoutTextWatermark(
			mark,
			{ width: 3000, height: 2000 },
			measure
		);
		// 4% of 3000 = 120px; box 600 × 86; margin 1% = 30.
		expect(layout).toEqual({ fontSize: 120, x: 2370, y: 1970 });
	});

	it('keeps the proportion on a small original', () => {
		const layout = layoutTextWatermark(
			mark,
			{ width: 300, height: 200 },
			measure
		);
		// 12px; box 60 × 9; margin 3.
		expect(layout).toEqual({ fontSize: 12, x: 237, y: 197 });
	});
});

describe('layoutImageWatermark', () => {
	const imageMark = (overrides) => ({
		...resolveWatermarkPreviewMark(
			{ ...TEXT_GROUP, customSettingsWatermark: false },
			GLOBAL
		),
		...overrides,
	});
	const source = { width: 1000, height: 800 };
	const file = { width: 400, height: 200 };

	it('scales to the set width and keeps the ratio', () => {
		expect(layoutImageWatermark(imageMark({}), source, file)).toEqual({
			x: 10,
			y: 10,
			width: 100,
			height: 50,
		});
	});

	it('scales to the set height, or to both', () => {
		expect(
			layoutImageWatermark(
				imageMark({ dimensionWidth: 0, dimensionHeight: 30 }),
				source,
				file
			)
		).toMatchObject({ width: 60, height: 30 });
		expect(
			layoutImageWatermark(
				imageMark({ dimensionWidth: 120, dimensionHeight: 90 }),
				source,
				file
			)
		).toMatchObject({ width: 120, height: 90 });
	});

	it('keeps 25% of a mark larger than the image', () => {
		expect(
			layoutImageWatermark(
				imageMark({ dimensionWidth: 0, position: 'bottom_right' }),
				{ width: 300, height: 300 },
				file
			)
		).toEqual({ x: 190, y: 240, width: 100, height: 50 });
	});

	it("uses the gallery's margin share with Override on", () => {
		expect(
			layoutImageWatermark(
				imageMark({ margin: { share: 2 } }),
				source,
				file
			)
		).toMatchObject({ x: 20, y: 20 });
	});
});

describe('imageContentRect', () => {
	const natural = { naturalWidth: 300, naturalHeight: 200 };

	it('fills the box by default', () => {
		expect(
			imageContentRect({ boxWidth: 100, boxHeight: 100, ...natural })
		).toEqual({ left: 0, top: 0, width: 100, height: 100 });
	});

	it('covers, centred or at the focal point', () => {
		expect(
			imageContentRect({
				boxWidth: 100,
				boxHeight: 100,
				...natural,
				objectFit: 'cover',
			})
		).toEqual({ left: -25, top: 0, width: 150, height: 100 });
		expect(
			imageContentRect({
				boxWidth: 100,
				boxHeight: 100,
				...natural,
				objectFit: 'cover',
				objectPosition: '0% 50%',
			})
		).toEqual({
			left: expect.closeTo(0),
			top: 0,
			width: 150,
			height: 100,
		});
	});

	it('contains, letterboxed', () => {
		expect(
			imageContentRect({
				boxWidth: 100,
				boxHeight: 100,
				...natural,
				objectFit: 'contain',
			})
		).toEqual({
			left: 0,
			top: expect.closeTo(50 / 3),
			width: 100,
			height: expect.closeTo(200 / 3),
		});
	});
});

describe('sourceFrameRect', () => {
	it('is the drawn rect when the served size is proportional', () => {
		const content = { left: -25, top: 0, width: 150, height: 100 };
		expect(
			sourceFrameRect(
				content,
				{ width: 300, height: 200 },
				{ width: 3000, height: 2000 }
			)
		).toEqual(content);
	});

	it('extends past a cropped size by the crop', () => {
		// A 300 × 300 crop of a 3000 × 2000 original: scaled to 450 × 300, 75px cut each side.
		expect(
			sourceFrameRect(
				{ left: 0, top: 0, width: 150, height: 150 },
				{ width: 300, height: 300 },
				{ width: 3000, height: 2000 }
			)
		).toEqual({ left: -37.5, top: 0, width: 225, height: 150 });
	});
});
