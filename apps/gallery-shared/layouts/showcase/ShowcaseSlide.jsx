/**
 * Single Showcase strip slide — natural aspect image + optional link / lightbox hook.
 *
 * @package
 */

import { memo, useCallback, useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import {
	resolveGalleryItemLink,
	isSimpleGalleryLinkMode,
} from '../../utils/resolveGalleryItemLink';
import { isSettingsEditorPreview } from '../../utils/displayContext';
import GalleryPreviewAdminToolbarSlot from '../../components/GalleryPreviewAdminToolbarSlot';
import { prepareItemData } from '../../utils/prepareItemData';
import GalleryItemExpandableSocials from '../../components/social/GalleryItemExpandableSocials';

/**
 * @param {object} itemData
 * @returns {string}
 */
function resolveImageSrc(itemData) {
	const candidates = [
		itemData?.src,
		itemData?.thumbnail,
		itemData?.url,
		itemData?.full,
	];
	for (const c of candidates) {
		if (typeof c === 'string' && c.trim() !== '') {
			return c.trim();
		}
	}
	return '';
}

/**
 * @param {object} props
 * @param {string} props.itemKey
 * @param {object} props.itemData
 * @param {object} props.config
 * @param {number} props.width
 * @param {number} props.height
 * @param {number} [props.marginX]
 * @param {boolean} props.isActive
 * @param {boolean} props.lazy
 * @param {(key: string, ratio: number) => void} [props.onAspectRatio]
 * @param {() => void} [props.onSelect]
 */
function ShowcaseSlide({
	itemKey,
	itemData,
	config,
	width,
	height,
	marginX = 0,
	isActive,
	lazy,
	onAspectRatio,
	onSelect,
}) {
	const isPreview = useSelector((s) =>
		isSettingsEditorPreview(s.gallery.metadata)
	);
	const src = resolveImageSrc(itemData);
	const alt =
		typeof itemData?.alt === 'string'
			? itemData.alt
			: typeof itemData?.title === 'string'
				? itemData.title
				: '';
	const simpleLinkPreview =
		isPreview && isSimpleGalleryLinkMode(config?.lightbox);
	const link = resolveGalleryItemLink(itemData, config, {
		forceNewTab: simpleLinkPreview,
	});
	const showLink = link.showLink && (!isPreview || simpleLinkPreview);
	const imageId =
		itemData?.id ??
		itemData?.image_id ??
		itemData?.attachmentId ??
		itemData?.attachment_id ??
		'';

	const prepared = useMemo(
		() => prepareItemData(itemData, config),
		[itemData, config]
	);
	/* Showcase has no figc overlay — always use the share FAB when socials are on. */
	const showExpandableSocials =
		!isPreview &&
		prepared &&
		!prepared.hideSocials &&
		Array.isArray(prepared.socials) &&
		prepared.socials.length > 0;

	const handleLoad = useCallback(
		(e) => {
			const img = e?.currentTarget;
			const nw = img?.naturalWidth;
			const nh = img?.naturalHeight;
			if (nw > 0 && nh > 0 && typeof onAspectRatio === 'function') {
				onAspectRatio(itemKey, nw / nh);
			}
		},
		[itemKey, onAspectRatio]
	);

	const img = src ? (
		<img
			className="modula-showcase__img pic"
			src={src}
			alt={alt}
			width={Math.round(width)}
			height={Math.round(height)}
			loading={lazy ? 'lazy' : 'eager'}
			decoding="async"
			draggable={false}
			onLoad={handleLoad}
		/>
	) : null;

	const inner = showLink ? (
		<a
			className={
				link.isSimpleLink
					? 'modula-item-link modula-simple-link tile-inner'
					: 'modula-item-link tile-inner'
			}
			href={link.href || '#'}
			{...(link.target
				? { target: link.target, rel: 'noopener noreferrer' }
				: {})}
			{...(link.role ? { role: link.role } : {})}
			{...(imageId !== '' && imageId !== undefined && imageId !== null
				? { 'data-image-id': String(imageId) }
				: {})}
			onMouseDown={(e) => {
				/* Avoid sticky focus ring after pointer drag/click. */
				e.preventDefault();
			}}
			onClick={(e) => {
				if (onSelect) {
					onSelect();
				}
				if (!link.isSimpleLink && link.href === '#') {
					e.preventDefault();
				}
			}}
		>
			{img}
		</a>
	) : (
		<button
			type="button"
			className="modula-showcase__hit"
			onMouseDown={(e) => {
				e.preventDefault();
			}}
			onClick={() => onSelect?.()}
			aria-label={alt || undefined}
		>
			{img}
		</button>
	);

	return (
		<div
			className={
				'modula-item modula-showcase__slide' +
				(isActive ? ' is-active' : '')
			}
			style={{
				width: `${Math.round(width)}px`,
				height: `${Math.round(height)}px`,
				marginLeft:
					marginX > 0 ? `${Math.round(marginX)}px` : undefined,
				marginRight:
					marginX > 0 ? `${Math.round(marginX)}px` : undefined,
			}}
			data-width={Math.round(width)}
			data-height={Math.round(height)}
		>
			{isPreview ? (
				<GalleryPreviewAdminToolbarSlot itemData={itemData} />
			) : null}
			{inner}
			{showExpandableSocials ? (
				<GalleryItemExpandableSocials
					itemId={prepared.id}
					socials={prepared.socials}
					desktopCollapsed
				/>
			) : null}
		</div>
	);
}

export default memo(ShowcaseSlide);
