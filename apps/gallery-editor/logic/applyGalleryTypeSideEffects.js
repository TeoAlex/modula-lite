import {
	isPolaroidDefaultShadowColor,
	isPolaroidPresetShadowColor,
	isPolaroidPresetShadowSize,
	POLAROID_DEFAULT_SHADOW_COLOR,
	POLAROID_DEFAULT_SHADOW_SIZE,
} from 'gallery-shared/utils/polaroidFrameShadow';
import {
	isGalleryTypeWithoutFilters,
	isGalleryTypeWithoutPagination,
} from 'gallery-shared/constants/galleryLayoutDefaults';
import { clampMasonryGalleryWidth } from 'gallery-shared/utils/clampMasonryGalleryWidth';

/** v2 style.shadowColor schema default — no tile shadow. */
const STYLE_DEFAULT_SHADOW_COLOR = '#ffffff';

/**
 * Apply style defaults when the gallery type changes (e.g. polaroid shadow preset).
 *
 * @param {import('@tanstack/react-form').ReactFormExtendedApi} form
 * @param {unknown} prevType
 * @param {unknown} nextType
 */
export function applyGalleryTypeSideEffects(form, prevType, nextType) {
	const prev = String(prevType ?? '');
	const next = String(nextType ?? '');
	const style = form.state.values?.style;

	if (next === 'polaroid' && prev !== 'polaroid') {
		const shadowSize = parseInt(style?.shadowSize ?? 0, 10) || 0;
		if (shadowSize === 0) {
			form.setFieldValue(
				'style.shadowSize',
				POLAROID_DEFAULT_SHADOW_SIZE
			);
		}
		if (isPolaroidDefaultShadowColor(style?.shadowColor)) {
			form.setFieldValue(
				'style.shadowColor',
				POLAROID_DEFAULT_SHADOW_COLOR
			);
		}
		form.setFieldValue('polaroid.uniformSize', true);
		form.setFieldValue('polaroid.uniformColumns', 3);
		return;
	}

	if (prev === 'polaroid' && next !== 'polaroid') {
		if (isPolaroidPresetShadowSize(style?.shadowSize)) {
			form.setFieldValue('style.shadowSize', 0);
		}
		if (isPolaroidPresetShadowColor(style?.shadowColor)) {
			form.setFieldValue('style.shadowColor', STYLE_DEFAULT_SHADOW_COLOR);
		}
	}

	if (next === 'grid') {
		const width = form.state.values?.general?.width;
		const clamped = clampMasonryGalleryWidth(width, 'grid');
		if (clamped !== width) {
			form.setFieldValue('general.width', clamped);
		}
	}

	if (next === 'template' && prev !== 'template') {
		const currentLayout = String(
			form.state.values?.template?.templateLayout || ''
		).trim();
		if (!currentLayout) {
			form.setFieldValue('template.templateLayout', 'split-stack');
		}
	}

	if (
		isGalleryTypeWithoutPagination(next) &&
		form.state.values?.pagination?.enablePagination
	) {
		form.setFieldValue('pagination.enablePagination', false);
	}

	if (isGalleryTypeWithoutFilters(next)) {
		const filters = form.state.values?.filters?.filters;
		const hasFilters =
			Array.isArray(filters) &&
			filters.some((name) => String(name).trim() !== '');
		if (hasFilters) {
			form.setFieldValue('filters.filters', ['']);
		}
	}

	/*
	 * Do NOT reset lightbox.lightbox / slider.lightbox when switching to story /
	 * slider / video. Those layouts hide the Lightbox category and force no tile
	 * lightbox at runtime via settingsToConfig (isGalleryTypeWithoutLightbox).
	 * Mutating the form value permanently lost the user's choice when returning
	 * to Masonry / Creative / etc.
	 */
}
