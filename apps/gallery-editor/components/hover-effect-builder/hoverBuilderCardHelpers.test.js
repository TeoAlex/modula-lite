/**
 * Hover builder preview card class names.
 *
 * @jest-environment node
 */

import {
	buildHoverBuilderItemClassName,
	buildPreviewHoverTile,
	readHoverDimInput,
} from './hoverBuilderCardHelpers';

describe('buildHoverBuilderItemClassName', () => {
	it('adds is-forced-hover only when forceHover is true', () => {
		const className = buildHoverBuilderItemClassName({
			cardTreatment: 'zoom',
			dimOverlayOn: true,
			titleEnter: 'fade',
			captionEnter: 'fade',
			socialEnter: 'fade',
			graphicElement: 'none',
			graphicVisibility: 'on-hover',
			titleVisibility: 'on-hover',
			captionVisibility: 'on-hover',
			socialVisibility: 'on-hover',
			forceHover: true,
		});

		expect(className.split(' ')).toContain('is-forced-hover');
	});

	it('does not force hover at rest (Preview matches visitor until pointer hover)', () => {
		const className = buildHoverBuilderItemClassName({
			cardTreatment: 'zoom',
			dimOverlayOn: false,
			titleEnter: 'fade',
			captionEnter: 'fade',
			socialEnter: 'fade',
			graphicElement: 'none',
			graphicVisibility: 'on-hover',
			titleVisibility: 'on-hover',
			captionVisibility: 'on-hover',
			socialVisibility: 'on-hover',
		});

		expect(className.split(' ')).not.toContain('is-forced-hover');
	});
});

describe('buildPreviewHoverTile', () => {
	it('gives the preview tiles no hover effect without a builder, as the frontend does', () => {
		expect(
			buildPreviewHoverTile({
				builder: null,
				hover: { dimOverlay: true },
				captionBelowImage: false,
			})
		).toBeNull();
	});

	it('darkens with the chosen Dim color and strength', () => {
		const tile = buildPreviewHoverTile({
			builder: { dimOverlay: true, cardTreatment: 'zoom' },
			hover: { hoverColor: '#C2255C', hoverOpacity: 50 },
			captionBelowImage: false,
		});

		expect(tile.className.split(' ')).toEqual(
			expect.arrayContaining([
				'modula-hover-v2',
				'modula-hover-card--zoom',
				'modula-hover-card--dim-addon',
			])
		);
		expect(tile.style['--modula-hover-overlay-tint']).toBe('#c2255c');
		expect(tile.style['--modula-hover-dim-active-opacity']).toBe('0.5');
	});

	it('leaves the dim vars out when Darken on hover is off', () => {
		const tile = buildPreviewHoverTile({
			builder: { dimOverlay: false },
			hover: { hoverColor: '#C2255C', hoverOpacity: 50 },
			captionBelowImage: false,
		});

		expect(tile.className.split(' ')).not.toContain(
			'modula-hover-card--dim-addon'
		);
		expect(tile.style).not.toHaveProperty('--modula-hover-overlay-tint');
	});

	it('skips the title and caption slots when captions sit below the image', () => {
		const tile = buildPreviewHoverTile({
			builder: {},
			hover: {},
			captionBelowImage: true,
		});

		expect(tile.className).not.toMatch(/--(title|caption)--/);
		expect(tile.className.split(' ')).toContain(
			'modula-hover-visibility--social--on-hover'
		);
	});
});

describe('readHoverDimInput', () => {
	it('falls back to a 50% black dim', () => {
		expect(readHoverDimInput({})).toEqual({
			hoverColor: 'rgba(0,0,0,.5)',
			hoverOpacityPct: 50,
		});
	});

	it('clamps the strength to 0–100', () => {
		expect(
			readHoverDimInput({ hoverColor: ' #fff ', hoverOpacity: 140 })
		).toEqual({ hoverColor: '#fff', hoverOpacityPct: 100 });
	});
});
