/*
 * Seam: the static bar's settings on the editor canvas (Lite ticket 96). The
 * gallery's dynamic filter CSS doesn't reach the canvas, so the bar carries
 * its alignment and colours as custom properties. On the dark stage the
 * visitor's default ink (none set, or black, as the design reads it) gives
 * way to the stage inks, so the bar has no colour of its own then.
 */
import { canvasFiltersPreviewBarStyle } from './canvasFiltersPreviewBarStyle';

describe('canvasFiltersPreviewBarStyle', () => {
	test('no settings: no custom properties, the stage inks apply', () => {
		expect(canvasFiltersPreviewBarStyle({})).toEqual({});
		expect(canvasFiltersPreviewBarStyle(undefined)).toEqual({});
	});

	test.each([
		['left', 'flex-start'],
		['center', 'center'],
		['right', 'flex-end'],
	])('alignment %s sets %s', (alignment, value) => {
		expect(
			canvasFiltersPreviewBarStyle({ filterTextAlignment: alignment })
		).toEqual({ '--modula-canvas-filters-align': value });
	});

	test('alignment "none" (Inherit) sets nothing', () => {
		expect(
			canvasFiltersPreviewBarStyle({ filterTextAlignment: 'none' })
		).toEqual({});
	});

	test('set colours carry over: the link colour and the current chip’s', () => {
		expect(
			canvasFiltersPreviewBarStyle({
				filterLinkColor: ' rgba(200,40,40,1) ',
				filterLinkHoverColor: '#ffcc00',
			})
		).toEqual({
			'--modula-canvas-filters-link': 'rgba(200,40,40,1)',
			'--modula-canvas-filters-current': '#ffcc00',
		});
	});

	test.each([
		'#000',
		'#000000',
		'#000f',
		'rgba(0, 0, 0, 1)',
		'rgba(0,0,0,1.0)',
		'rgb(0,0,0)',
		'rgb(0 0 0)',
		'rgb(0 0 0 / 100%)',
		'Black',
	])('black (%s) reads as the default ink', (black) => {
		expect(
			canvasFiltersPreviewBarStyle({
				filterLinkColor: black,
				filterLinkHoverColor: black,
			})
		).toEqual({});
	});

	test.each(['rgba(0,0,0,0.5)', '#0000', '#111111'])(
		'%s is a colour of its own',
		(color) => {
			expect(
				canvasFiltersPreviewBarStyle({ filterLinkColor: color })
			).toEqual({ '--modula-canvas-filters-link': color });
		}
	);
});
