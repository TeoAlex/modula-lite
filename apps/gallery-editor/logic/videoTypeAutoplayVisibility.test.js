/**
 * Seam: Video-type main-player autoplay / loop visibility + disable gates.
 *
 * @jest-environment node
 */

import { findFieldByGroupedPath } from '../data/formSchema';
import {
	isEditorDisabledWhen,
	isFieldVisible,
} from './fieldVisibility';

const autoplayThumbnail = { groupedPath: 'video.autoplayThumbnail' };
const loopVideos = { groupedPath: 'video.loopVideos' };
const autoplayVideos = { groupedPath: 'video.autoplayVideos' };
const previewVideo = { groupedPath: 'video.previewVideo' };

describe('Video-type autoplay sidebar visibility', () => {
	it('shows start-by-itself and loop for Video type, hides lightbox start-on-open', () => {
		const video = { general: { type: 'video' }, video: {} };
		expect(isFieldVisible(autoplayThumbnail, video)).toBe(true);
		expect(isFieldVisible(loopVideos, video)).toBe(true);
		expect(isFieldVisible(autoplayVideos, video)).toBe(false);
		expect(isFieldVisible(previewVideo, video)).toBe(false);
	});

	it('keeps lightbox autoplay pair and hover preview fields for grid galleries', () => {
		const grid = {
			general: { type: 'creative-gallery' },
			video: { previewVideo: true },
		};
		expect(isFieldVisible(autoplayVideos, grid)).toBe(true);
		expect(isFieldVisible(loopVideos, grid)).toBe(true);
		expect(isFieldVisible(autoplayThumbnail, grid)).toBe(true);
		expect(isFieldVisible(previewVideo, grid)).toBe(true);
	});

	it('does not disable start-by-itself on Video type when Hover preview is off', () => {
		const schema = findFieldByGroupedPath('video.autoplayThumbnail')?.field
			?.schema;
		expect(schema?.editorDisabledWhen).toBeTruthy();
		expect(
			isEditorDisabledWhen(schema, {
				general: { type: 'video' },
				video: { previewVideo: false },
			})
		).toBe(false);
	});

	it('still disables start-by-itself on grid galleries when Hover preview is off', () => {
		const schema = findFieldByGroupedPath('video.autoplayThumbnail')?.field
			?.schema;
		expect(schema?.editorDisabledWhen).toBeTruthy();
		expect(
			isEditorDisabledWhen(schema, {
				general: { type: 'creative-gallery' },
				video: { previewVideo: false },
			})
		).toBe(true);
		expect(
			isEditorDisabledWhen(schema, {
				general: { type: 'creative-gallery' },
				video: { previewVideo: true },
			})
		).toBe(false);
	});
});
