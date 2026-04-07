/**
 * V2-only tile: solid content block or rendered shortcode (no attachment).
 *
 * @package
 */

import GalleryPreviewItemAdminToolbar from './GalleryPreviewItemAdminToolbar';
import { useSelector } from 'react-redux';
import {
	DEFAULT_CONTENT_BLOCK_BACKGROUND,
	contrastingForegroundForBackground,
} from '../utils/contentBlockContrast';
import {
	blockFontFamilyCss,
	blockPaddingToCss,
} from '../utils/contentBlockLayout';
import {
	isContentBlockGalleryItemRow,
	isEmbeddedGalleryItemRow,
} from '../utils/embeddedGalleryItemKinds';

/**
 * @param {Object} props
 * @param {Object} props.itemData - Bootstrap item (itemKind content_block|shortcode).
 * @param {Object} [props.style]  - Layout slot style.
 */
export default function EmbeddedGalleryItem({ itemData, style = null }) {
	const isSettingsEditorPreview = useSelector(
		(s) =>
			s.gallery.metadata?.displayContext === 'settings-editor-preview' ||
			s.gallery.metadata?.staticStoryLayout === true
	);
	/**
	 * Story settings-editor stack (`.modula-story-editor-stack`) sizes tiles via CSS
	 * (`width: clamp(...)` + `aspect-ratio`). Image slides skip inline `width: 100%` because they
	 * carry `f-carousel__slide`; embedded tiles must not override that sizing.
	 */
	const useStoryEditorStackTileBox = useSelector(
		(s) =>
			s.gallery.config?.type === 'story' &&
			(s.gallery.metadata?.displayContext === 'settings-editor-preview' ||
				s.gallery.metadata?.staticStoryLayout === true)
	);

	let kind = itemData?.itemKind;
	if (!kind) {
		if (isContentBlockGalleryItemRow(itemData)) {
			kind = 'content_block';
		} else if (isEmbeddedGalleryItemRow(itemData)) {
			kind = 'shortcode';
		}
	}
	const bg =
		itemData?.blockBackgroundColor || DEFAULT_CONTENT_BLOCK_BACKGROUND;
	const fgExplicit = String(itemData?.blockTextColor || '').trim();
	const fg = fgExplicit || contrastingForegroundForBackground(bg);
	const padCss = blockPaddingToCss(itemData?.blockPaddingPreset);
	const fontFamily = blockFontFamilyCss(itemData?.blockFontPreset);
	const isContentBlock = kind === 'content_block';

	const inner =
		kind === 'shortcode' ? (
			<div
				className="modula-embedded-shortcode"
				// Server-rendered shortcode HTML (same trust as PHP output).
				dangerouslySetInnerHTML={{
					__html: String(itemData?.shortcodeHtml || ''),
				}}
			/>
		) : (
			<div
				className="modula-embedded-block-inner"
				style={{
					color: fg,
					fontFamily,
				}}
			>
				{itemData?.title ? (
					<div className="modula-embedded-block__title">
						{itemData.title}
					</div>
				) : null}
				{itemData?.description ? (
					<div className="modula-embedded-block__description">
						{itemData.description}
					</div>
				) : null}
				{itemData?.blockBodyHtml ? (
					<div
						className="modula-embedded-block__body"
						dangerouslySetInnerHTML={{
							__html: String(itemData.blockBodyHtml),
						}}
					/>
				) : null}
			</div>
		);

	return (
		<div
			className={[
				'modula-item',
				'modula-item--embedded',
				kind
					? `modula-item--embedded-${String(kind).replace(/_/g, '-')}`
					: '',
			]
				.filter(Boolean)
				.join(' ')}
			data-embedded-id={itemData?.embeddedId || itemData?.id}
			data-item-kind={kind}
			data-width={itemData?.width ?? 2}
			data-height={itemData?.height ?? 2}
			style={{
				position: 'relative',
				...(useStoryEditorStackTileBox
					? {}
					: { width: '100%', height: '100%' }),
				boxSizing: 'border-box',
				backgroundColor: isContentBlock ? bg : undefined,
				/* Padding lives on .modula-item-content: a full-bleed absolute child would ignore outer padding. */
				overflow: isContentBlock ? 'hidden' : 'auto',
				...(style || {}),
			}}
		>
			{isSettingsEditorPreview ? (
				<div className="modula-item-preview-admin-mount">
					<div className="modula-item-preview-admin-mount__inner">
						<GalleryPreviewItemAdminToolbar itemData={itemData} />
					</div>
				</div>
			) : null}
			<div
				className="modula-item-overlay"
				style={{ position: 'absolute', inset: 0 }}
				aria-hidden="true"
			/>
			<div
				className="modula-item-content modula-item-content--embedded"
				style={{
					position: 'absolute',
					inset: 0,
					...(isContentBlock
						? {
								boxSizing: 'border-box',
								padding: padCss,
								overflow: 'auto',
						  }
						: {}),
				}}
			>
				{inner}
			</div>
		</div>
	);
}
