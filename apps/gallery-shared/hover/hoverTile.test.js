/**
 * Hover tile class names and vars (gallery preview, hover builder card, Pro
 * Albums canvas).
 *
 * @jest-environment node
 */

import {
	buildHoverBuilderItemClassName,
	buildPreviewHoverTile,
	readHoverDimInput,
} from './hoverTile';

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

	it('draws the Corner frame graphic in the Dim color', () => {
		const tile = buildPreviewHoverTile({
			builder: { dimOverlay: true, graphicElement: 'corner-frame' },
			hover: { hoverColor: '#C2255C', hoverOpacity: 40 },
			captionBelowImage: false,
		});

		expect(tile.className.split(' ')).toContain(
			'modula-hover-graphic--corner-frame'
		);
		expect(tile.className.split(' ')).not.toContain(
			'modula-hover-graphic-visibility--always'
		);
		// The stylesheet paints the frame with the tint (_hover-v2.scss).
		expect(tile.style['--modula-hover-overlay-tint']).toBe('#c2255c');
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

	it('places the slots on the text grid top to bottom, as the PHP item processor does', () => {
		const tile = buildPreviewHoverTile({
			builder: {
				slotPositions: {
					title: { x: 12, y: 16 },
					caption: { x: 50, y: 74 },
					social: { x: 88, y: 30 },
				},
			},
			hover: {},
			captionBelowImage: false,
		});

		expect(tile.style).toEqual(
			expect.objectContaining({
				'--modula-hover-row-y-1': '16',
				'--modula-hover-row-y-2': '30',
				'--modula-hover-row-y-3': '74',
				'--modula-hover-slot-row-title': '2',
				'--modula-hover-slot-row-social': '4',
				'--modula-hover-slot-row-caption': '6',
				// Only the low slot gives way to the share button: centred, both sides.
				'--modula-hover-slot-share-inset-title': '0',
				'--modula-hover-slot-share-inset-social': '0',
				'--modula-hover-slot-share-inset-caption': '2',
				// Social sits between title and caption: one scrim from the top
				// edge (the text block's middle, 45, is in the top half).
				'--modula-hover-scrim-title-rows': '1 / 7',
				'--modula-hover-scrim-title-only-rows': '1 / 3',
				'--modula-hover-scrim-caption-only-rows': '1 / 7',
			})
		);
	});

	it('gives close title and caption one scrim band, and far or bottom-edge text one scrim from the edge', () => {
		const scrimVars = (title, caption) =>
			buildPreviewHoverTile({
				builder: {
					slotPositions: {
						title: { x: 50, y: title },
						caption: { x: 50, y: caption },
						social: { x: 50, y: 88 },
					},
				},
				hover: {},
				captionBelowImage: false,
			}).style;

		// Balanced reveal (24 / 36): a band over both rows, or its own row alone.
		expect(scrimVars(24, 36)).toEqual(
			expect.objectContaining({
				'--modula-hover-scrim-title-rows': '2 / 5',
				'--modula-hover-scrim-title-only-rows': '2',
				'--modula-hover-scrim-caption-only-rows': '4',
			})
		);
		// Caption above the title still joins, spanning both rows.
		expect(scrimVars(36, 24)).toEqual(
			expect.objectContaining({
				'--modula-hover-scrim-title-rows': '2 / 5',
				'--modula-hover-scrim-title-only-rows': '4',
				'--modula-hover-scrim-caption-only-rows': '2',
			})
		);
		// The simple moves (70 / 84): text at the bottom edge, so one scrim
		// from the bottom edge up past the title, not a band per line.
		expect(scrimVars(70, 84)).toEqual(
			expect.objectContaining({
				'--modula-hover-scrim-title-rows': '2 / -1',
				'--modula-hover-scrim-title-only-rows': '2 / -1',
				'--modula-hover-scrim-caption-only-rows': '4 / -1',
			})
		);
		// Product card (70 / 82) stops short of the edge: still a band.
		expect(scrimVars(70, 82)).toEqual(
			expect.objectContaining({
				'--modula-hover-scrim-title-rows': '2 / 5',
				'--modula-hover-scrim-title-only-rows': '2',
				'--modula-hover-scrim-caption-only-rows': '4',
			})
		);
		// Far apart in the top half (the simple moves' old 18 / 50): one scrim
		// from the top edge down past the lower text row.
		expect(scrimVars(18, 50)).toEqual(
			expect.objectContaining({
				'--modula-hover-scrim-title-rows': '1 / 5',
				'--modula-hover-scrim-title-only-rows': '1 / 3',
				'--modula-hover-scrim-caption-only-rows': '1 / 5',
			})
		);
		// Far apart in the bottom half: from the upper text row to the bottom edge.
		expect(scrimVars(52, 80)).toEqual(
			expect.objectContaining({
				'--modula-hover-scrim-title-rows': '2 / -1',
				'--modula-hover-scrim-title-only-rows': '2 / -1',
				'--modula-hover-scrim-caption-only-rows': '4 / -1',
			})
		);
		expect(scrimVars(18, 50)).not.toHaveProperty(
			'--modula-hover-scrim-caption-display'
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
