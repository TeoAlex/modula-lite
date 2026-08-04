/**
 * Shared content block edit form state (preview modal + reorder modal).
 */
import {
	DEFAULT_CONTENT_BLOCK_BACKGROUND,
	contrastingForegroundForBackground,
	solidContrastingForegroundForBackground,
} from 'gallery-shared/utils/contentBlockContrast';
import {
	BLOCK_FONT_FAMILY_CSS,
	DEFAULT_BLOCK_FONT_PRESET,
	DEFAULT_BLOCK_PADDING_PRESET,
} from 'gallery-shared/utils/contentBlockLayout';
import {
	DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY,
	DEFAULT_BLOCK_BACKGROUND_POSITION,
	DEFAULT_BLOCK_BACKGROUND_REPEAT,
	DEFAULT_BLOCK_BACKGROUND_SIZE,
	normalizeBlockBackgroundImageId,
	normalizeBlockBackgroundOverlayOpacity,
	normalizeBlockBackgroundPosition,
	normalizeBlockBackgroundRepeat,
	normalizeBlockBackgroundSize,
} from 'gallery-shared/utils/contentBlockBackground';

/**
 * TinyMCE options for content-block body (paragraphs, lists, alignment).
 * Merged into WpClassicCaptionEditor defaults.
 */
export const CONTENT_BLOCK_BODY_TINYMCE_OPTIONS = Object.freeze({
	wpautop: true,
	forced_root_block: 'p',
	forced_br_newlines: false,
	force_p_newlines: true,
	toolbar1:
		'formatselect bold italic link bullist numlist blockquote alignleft aligncenter alignright',
});

/**
 * @param {Object} row Bootstrap / Redux content_block row.
 * @return {Object} Initial editor state.
 */
export function createContentBlockEditInitialState(row) {
	const padRaw = String(row.blockPaddingPreset || '')
		.trim()
		.toLowerCase();
	const fontRaw = String(row.blockFontPreset || '')
		.trim()
		.toLowerCase();
	return {
		title: String(row.title || '').trim(),
		description: String(row.description || '').trim(),
		blockBodyHtml: String(row.blockBodyHtml || '<p></p>'),
		bg:
			typeof row.blockBackgroundColor === 'string' &&
			row.blockBackgroundColor
				? row.blockBackgroundColor
				: DEFAULT_CONTENT_BLOCK_BACKGROUND,
		fgHex:
			typeof row.blockTextColor === 'string'
				? row.blockTextColor.trim()
				: '',
		blockPaddingPreset: ['tight', 'default', 'medium', 'generous'].includes(
			padRaw
		)
			? padRaw
			: DEFAULT_BLOCK_PADDING_PRESET,
		blockFontPreset: Object.prototype.hasOwnProperty.call(
			BLOCK_FONT_FAMILY_CSS,
			fontRaw
		)
			? fontRaw
			: DEFAULT_BLOCK_FONT_PRESET,
		blockBackgroundImageId: normalizeBlockBackgroundImageId(
			row.blockBackgroundImageId
		),
		blockBackgroundImageUrl:
			typeof row.blockBackgroundImageUrl === 'string'
				? row.blockBackgroundImageUrl.trim()
				: '',
		blockBackgroundOverlayOpacity: normalizeBlockBackgroundOverlayOpacity(
			row.blockBackgroundOverlayOpacity ??
				DEFAULT_BLOCK_BACKGROUND_OVERLAY_OPACITY
		),
		blockBackgroundSize: normalizeBlockBackgroundSize(
			row.blockBackgroundSize ?? DEFAULT_BLOCK_BACKGROUND_SIZE
		),
		blockBackgroundPosition: normalizeBlockBackgroundPosition(
			row.blockBackgroundPosition ?? DEFAULT_BLOCK_BACKGROUND_POSITION
		),
		blockBackgroundRepeat: normalizeBlockBackgroundRepeat(
			row.blockBackgroundRepeat ?? DEFAULT_BLOCK_BACKGROUND_REPEAT
		),
	};
}

/**
 * @param {Object|null} row
 * @return {string} Stable DOM/editor id suffix for the row.
 */
export function contentBlockRowStableKey(row) {
	if (!row) {
		return 'none';
	}
	return String(row.embeddedId || row.id || 'new').replace(
		/[^a-zA-Z0-9_-]/g,
		'-'
	);
}

/**
 * @param {Object} state Content block form state.
 * @return {Object} Fields for saveMergedGalleryItems merge.
 */
export function contentBlockStateToSaveFields(state) {
	const fgOut =
		state.fgHex && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(state.fgHex)
			? state.fgHex
			: '';
	const imageId = normalizeBlockBackgroundImageId(
		state.blockBackgroundImageId
	);
	return {
		title: state.title.trim(),
		description: state.description.trim(),
		blockBodyHtml: state.blockBodyHtml,
		blockBackgroundColor: state.bg,
		blockTextColor: fgOut,
		blockPaddingPreset: state.blockPaddingPreset,
		blockFontPreset: state.blockFontPreset,
		blockBackgroundImageId: imageId,
		/* Live preview only — stripped before POST via EMBEDDED_ROW_COMPUTED_SAVE_KEYS. */
		blockBackgroundImageUrl: imageId
			? typeof state.blockBackgroundImageUrl === 'string'
				? state.blockBackgroundImageUrl.trim()
				: ''
			: '',
		blockBackgroundOverlayOpacity: normalizeBlockBackgroundOverlayOpacity(
			state.blockBackgroundOverlayOpacity
		),
		blockBackgroundSize: normalizeBlockBackgroundSize(
			state.blockBackgroundSize
		),
		blockBackgroundPosition: normalizeBlockBackgroundPosition(
			state.blockBackgroundPosition
		),
		blockBackgroundRepeat: normalizeBlockBackgroundRepeat(
			state.blockBackgroundRepeat
		),
	};
}

/**
 * @param {Object} state
 * @return {string} Resolved text color for preview.
 */
export function resolveContentBlockTextColor(state) {
	if (state.fgHex) {
		return state.fgHex;
	}
	const hasImage =
		normalizeBlockBackgroundImageId(state.blockBackgroundImageId) > 0 ||
		(typeof state.blockBackgroundImageUrl === 'string' &&
			state.blockBackgroundImageUrl.trim() !== '');
	if (hasImage) {
		return solidContrastingForegroundForBackground(state.bg);
	}
	return contrastingForegroundForBackground(state.bg);
}
