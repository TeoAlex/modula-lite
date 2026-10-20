/**
 * Seam: Video max-height lives under Layout › More settings › General, next
 * to Alignment (Video type only), not in the Video category. The canvas does
 * not draw it, so it is not in the hub (ticket 20).
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isFieldVisible } from './fieldVisibility';

const layoutSections =
	SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === 'layout')?.hubSections ??
	[];
const generalPaths = (
	layoutSections
		.find((s) => s.id === 'more')
		?.items.find((s) => s.id === 'general')?.items ?? []
).map((s) => s.groupedPath);
const videoCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'video'
);
const videoHubItems = (videoCategory?.hubSections ?? []).flatMap(
	(s) => s.items ?? []
);

describe('Video max-height editor surface', () => {
	const videoValues = { general: { type: 'video' } };
	const gridValues = { general: { type: 'creative-gallery' } };

	it('lists video.maxHeight in Layout › More settings › General, after alignment', () => {
		expect(generalPaths.slice(0, 2)).toEqual([
			'general.alignment',
			'video.maxHeight',
		]);
	});

	it('hides video.maxHeight for non-Video gallery types', () => {
		const hit = getEnrichedFieldByGroupedPath('video.maxHeight');
		expect(hit?.field).toBeTruthy();
		expect(isFieldVisible(hit.field, videoValues)).toBe(true);
		expect(isFieldVisible(hit.field, gridValues)).toBe(false);
	});

	it('keeps video.maxHeight out of the Video category', () => {
		expect(videoHubItems.length).toBeGreaterThan(0);
		const paths = videoHubItems.flatMap((s) => [
			s.groupedPath,
			...(s.groupedPaths ?? []),
		]);
		expect(paths).not.toContain('video.maxHeight');
	});
});
