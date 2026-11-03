import {
	computeShowcaseTranslateX,
	resolveShowcaseActiveMarginX,
	resolveShowcaseTrackBoxes,
	resolveShowcaseTrackHeight,
	resolveShowcaseVisibleCount,
} from './showcaseModel';

const GAP = 32;
const SCALE = 1.4;

/**
 * Lays out the infinite strip the way ShowcaseLayout does and measures how
 * many photos the viewport shows: whole photos count 1, clipped edge photos
 * count their visible fraction.
 *
 * @param {Object}   opts
 * @param {number[]} opts.aspectRatios
 * @param {number}   opts.visibleCount  requested setting value
 * @param {number}   opts.viewportWidth
 * @param {number}   [opts.activeIndex]
 * @param {number}   [opts.gap]
 * @param {number}   [opts.centerScale]
 * @return {{ visible: number, whole: number, height: number }} photos seen,
 * photos seen whole, neighbour height
 */
function measureStrip({
	aspectRatios,
	visibleCount,
	viewportWidth,
	activeIndex = 0,
	gap = GAP,
	centerScale = SCALE,
}) {
	const n = aspectRatios.length;
	const count = resolveShowcaseVisibleCount({
		visibleCount,
		itemCount: n,
		simplify: false,
	});
	const height = resolveShowcaseTrackHeight({
		viewportWidth,
		gap,
		centerScale,
		mobile: false,
		aspectRatios,
		visibleCount: count,
	});
	const copies = n >= 2 ? 3 : 1;
	const { widths } = resolveShowcaseTrackBoxes({
		aspectRatios,
		neighborHeight: height,
		copies,
	});
	const trackIndex = (copies === 3 ? n : 0) + activeIndex;
	const translate = computeShowcaseTranslateX({
		slideWidths: widths,
		trackIndex,
		viewportWidth,
		gap,
		centerScale,
	});

	let visible = 0;
	let whole = 0;
	let start = translate;
	widths.forEach((w, i) => {
		// The active slide's margins equal its scale overhang, so its visible
		// footprint (margin + width + margin) is width × scale.
		const margin =
			i === trackIndex ? resolveShowcaseActiveMarginX(w, centerScale) : 0;
		const footprint = w + 2 * margin;
		const shown =
			Math.min(start + footprint, viewportWidth) - Math.max(start, 0);
		if (shown > 0.5) {
			visible += shown / footprint;
			if (shown >= footprint - 0.5) {
				whole += 1;
			}
		}
		start += footprint + gap;
	});
	return { visible, whole, height };
}

describe('resolveShowcaseVisibleCount', () => {
	it('keeps every setting value 2–5, even counts included', () => {
		[2, 3, 4, 5].forEach((value) => {
			expect(
				resolveShowcaseVisibleCount({
					visibleCount: value,
					itemCount: 12,
					simplify: false,
				})
			).toBe(value);
		});
	});

	it('never asks for more photos than the gallery has', () => {
		expect(
			resolveShowcaseVisibleCount({
				visibleCount: 5,
				itemCount: 3,
				simplify: false,
			})
		).toBe(3);
		expect(
			resolveShowcaseVisibleCount({
				visibleCount: 4,
				itemCount: 2,
				simplify: false,
			})
		).toBe(2);
	});

	it('drops to an odd count when fewer photos than asked are even', () => {
		expect(
			resolveShowcaseVisibleCount({
				visibleCount: 5,
				itemCount: 4,
				simplify: false,
			})
		).toBe(3);
		// Enough photos: an even setting stays even.
		expect(
			resolveShowcaseVisibleCount({
				visibleCount: 4,
				itemCount: 4,
				simplify: false,
			})
		).toBe(4);
	});

	it('shows one photo for a single item or Simplify on phones', () => {
		expect(
			resolveShowcaseVisibleCount({
				visibleCount: 4,
				itemCount: 1,
				simplify: false,
			})
		).toBe(1);
		expect(
			resolveShowcaseVisibleCount({
				visibleCount: 4,
				itemCount: 12,
				simplify: true,
			})
		).toBe(1);
	});
});

describe('computeShowcaseTranslateX', () => {
	it('centres a lone photo, whatever Active photo position was saved (editor-qa 2026-10-29, ticket 28)', () => {
		const viewportWidth = 960;
		[300, 720].forEach((width) => {
			const translate = computeShowcaseTranslateX({
				slideWidths: [width],
				trackIndex: 0,
				viewportWidth,
				gap: GAP,
				centerScale: SCALE,
				centerBias: 'left',
			});
			const margin = resolveShowcaseActiveMarginX(width, SCALE);
			expect(translate + margin + width / 2).toBeCloseTo(
				viewportWidth / 2
			);
		});
	});
});

describe('Showcase strip shows the chosen number of photos', () => {
	const landscape = Array(10).fill(1.5);
	const portrait = Array(10).fill(0.75);
	const mixed = [1.5, 0.67, 1, 1.78, 0.75, 1.33, 0.8, 1.5, 1, 0.67];

	// The 1% side margin lets an even count's edge halves show slightly more.
	const TOLERANCE = 0.15;

	describe.each([
		['landscape', landscape],
		['portrait', portrait],
	])('%s photos', (_label, aspectRatios) => {
		it.each([2, 3, 4, 5])('count %i shows that many', (count) => {
			[768, 1000, 1200].forEach((viewportWidth) => {
				const { visible } = measureStrip({
					aspectRatios,
					visibleCount: count,
					viewportWidth,
				});
				expect(visible).toBeGreaterThan(count - TOLERANCE);
				expect(visible).toBeLessThan(count + TOLERANCE);
			});
		});
	});

	it('odd counts show whole photos: the centre plus neighbours', () => {
		[3, 5].forEach((count) => {
			const { whole, visible } = measureStrip({
				aspectRatios: landscape,
				visibleCount: count,
				viewportWidth: 1100,
			});
			expect(whole).toBe(count);
			expect(visible).toBeCloseTo(count, 0);
		});
	});

	it('even counts show whole photos plus half a photo at each edge', () => {
		[2, 4].forEach((count) => {
			const { whole, visible } = measureStrip({
				aspectRatios: landscape,
				visibleCount: count,
				viewportWidth: 1100,
			});
			expect(whole).toBe(count - 1);
			expect(visible).toBeGreaterThan(count - TOLERANCE);
			expect(visible).toBeLessThan(count + TOLERANCE);
		});
	});

	it('each count gives a distinct strip height', () => {
		const heights = [2, 3, 4, 5].map(
			(count) =>
				measureStrip({
					aspectRatios: landscape,
					visibleCount: count,
					viewportWidth: 1100,
				}).height
		);
		expect(new Set(heights).size).toBe(4);
		expect([...heights].sort((a, b) => b - a)).toEqual(heights);
	});

	it('caps the strip height, so tall photos on wide screens show more', () => {
		const { visible, height } = measureStrip({
			aspectRatios: portrait,
			visibleCount: 2,
			viewportWidth: 1600,
		});
		expect(height).toBe(640);
		expect(visible).toBeGreaterThan(2);
	});

	/*
	 * Mixed shapes: the height fits the widest half-window, so that side ends
	 * at the viewport edge and narrower sides show a little more past it,
	 * while the strip keeps one height as the carousel moves.
	 */
	it.each([2, 3, 4, 5])(
		'mixed photos: count %i always shows at least that many',
		(count) => {
			const visibleByActive = mixed.map(
				(_ar, activeIndex) =>
					measureStrip({
						aspectRatios: mixed,
						visibleCount: count,
						viewportWidth: 1100,
						activeIndex,
					}).visible
			);
			visibleByActive.forEach((visible) => {
				expect(visible).toBeGreaterThan(count - TOLERANCE);
			});
			expect(Math.min(...visibleByActive)).toBeLessThan(count + 1);
		}
	);

	it('a gallery smaller than the count shows each photo once', () => {
		const { whole, visible } = measureStrip({
			aspectRatios: [1.5, 1.5, 1.5],
			visibleCount: 5,
			viewportWidth: 1100,
		});
		expect(whole).toBe(3);
		expect(visible).toBeCloseTo(3, 0);
	});
});

describe('resolveShowcaseTrackHeight on phones (Simplify)', () => {
	it('sizes one photo to the phone width', () => {
		const height = resolveShowcaseTrackHeight({
			viewportWidth: 375,
			gap: GAP,
			centerScale: 1,
			mobile: true,
			aspectRatios: [1.5, 0.75],
			visibleCount: 1,
		});
		// Widest photo (1.5) fills 94% of the phone width.
		expect(height).toBe(Math.round((375 * 0.94) / 1.5));
	});
});
