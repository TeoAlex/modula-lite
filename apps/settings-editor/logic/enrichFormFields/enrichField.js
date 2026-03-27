import { EDITOR_UI_BY_PATH } from '../../data/editorFieldUi';
import { patchAppearanceCaptionsFields } from './patches/appearanceCaptions';
import { patchCollapsibleHierarchyMeta } from './patches/collapsibleHierarchy';
import { patchDeeplinkFields } from './patches/deeplink';
import { patchDownloadFields } from './patches/download';
import { patchExifFields } from './patches/exif';
import { patchFiltersFields } from './patches/filters';
import { patchGalleryAndLayoutFields } from './patches/galleryLayout';
import { patchHoverTabFields } from './patches/hover';
import { patchImageGuardianFields } from './patches/imageGuardian';
import { patchLightboxTabFields } from './patches/lightbox';
import { patchPaginationFields } from './patches/pagination';
import { patchPerformanceControls } from './patches/performance';
import { patchResponsiveAndSliderBreakpointFields } from './patches/responsive';
import { patchSlideshowFields } from './patches/slideshow';
import { patchSliderImageFields } from './patches/slider';
import { patchSocialFields } from './patches/social';
import { patchVideoFields } from './patches/video';
import { patchWatermarkFields } from './patches/watermark';
import { patchZoomFields } from './patches/zoom';

/**
 * @param {Object} field Raw schema field.
 * @param {number} index Original index within group.
 * @return {Object} Field with `editorUi` and performance patches.
 */
export function enrichField(field, index) {
	const path = field.groupedPath || '';
	const uiPatch = EDITOR_UI_BY_PATH[path] || {};
	let next = {
		...field,
		editorUi: {
			...uiPatch,
			_orig: index,
		},
	};
	next = patchPerformanceControls(next);
	next = patchGalleryAndLayoutFields(next);
	next = patchSliderImageFields(next);
	next = patchResponsiveAndSliderBreakpointFields(next);
	next = patchAppearanceCaptionsFields(next);
	next = patchSocialFields(next);
	next = patchPaginationFields(next);
	next = patchVideoFields(next);
	next = patchDeeplinkFields(next);
	next = patchSlideshowFields(next);
	next = patchZoomFields(next);
	next = patchDownloadFields(next);
	next = patchLightboxTabFields(next);
	next = patchHoverTabFields(next);
	next = patchFiltersFields(next);
	next = patchWatermarkFields(next);
	next = patchImageGuardianFields(next);
	next = patchExifFields(next);
	next = patchCollapsibleHierarchyMeta(next);
	return next;
}
