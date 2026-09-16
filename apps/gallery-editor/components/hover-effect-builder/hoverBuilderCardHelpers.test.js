/**
 * Hover builder preview card class names.
 *
 * @jest-environment node
 */

import { buildHoverBuilderItemClassName } from './hoverBuilderCardHelpers';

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
