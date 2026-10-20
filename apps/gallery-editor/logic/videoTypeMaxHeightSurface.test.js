/**
 * Seam: Video max-height lives in the Layout hub next to width and alignment
 * (Video type only), not in the Video category.
 *
 * @jest-environment node
 */

import { SETTINGS_EDITOR_CATEGORIES } from '../constants/editorStructure';
import { getEnrichedFieldByGroupedPath } from '../data/formSchema';
import { isFieldVisible } from './fieldVisibility';

const layoutSections =
	SETTINGS_EDITOR_CATEGORIES.find((c) => c.name === 'layout')?.hubSections ??
	[];
const hubPaths = (layoutSections.find((s) => s.id === 'hub')?.items ?? [])
	.filter((s) => s.type === 'field')
	.map((s) => s.groupedPath);
const videoCategory = SETTINGS_EDITOR_CATEGORIES.find(
	(c) => c.name === 'video'
);
const videoHubItems = (videoCategory?.hubSections ?? []).flatMap(
	(s) => s.items ?? []
);

describe('Video max-height editor surface', () => {
	const videoValues = { general: { type: 'video' } };
	const gridValues = { general: { type: 'creative-gallery' } };

	it('lists video.maxHeight in the Layout hub right after width and alignment', () => {
		const widthIdx = hubPaths.indexOf('general.width');
		expect(widthIdx).toBeGreaterThanOrEqual(0);
		expect(hubPaths.slice(widthIdx, widthIdx + 3)).toEqual([
			'general.width',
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
