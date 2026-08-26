/**
 * Single Showcase strip slide — natural aspect image + optional link / lightbox hook.
 * Consumes the item-tile view model (strip policy: media + link + socials).
 *
 * @package
 */

import { memo, useCallback, useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import { isSimpleGalleryLinkMode } from '../../utils/resolveGalleryItemLink';
import { isSettingsEditorPreview } from '../../utils/displayContext';
import GalleryPreviewAdminToolbarSlot from '../../components/GalleryPreviewAdminToolbarSlot';
import { getItemTileViewModel } from '../../utils/galleryItemViewModel';
import GalleryItemExpandableSocials from '../../components/social/GalleryItemExpandableSocials';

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
	/*
	 * Settings-editor preview hides Fancybox tile links. Direct / External URL
	 * must still render real <a> overlays; open in a new tab so the editor stays.
	 */
	const simpleLinkPreview =
		isPreview && isSimpleGalleryLinkMode(config?.lightbox);

	const vm = useMemo(
		() =>
			getItemTileViewModel(itemData, config, {
				renderLinks: !isPreview || simpleLinkPreview,
				forceLinkNewTab: simpleLinkPreview,
				fillSlot: false,
			}),
		[itemData, config, isPreview, simpleLinkPreview]
	);

	const src = typeof vm?.imageSrc === 'string' ? vm.imageSrc.trim() : '';
	const alt = typeof vm?.item?.alt === 'string' ? vm.item.alt : '';
	const showLink = Boolean(vm?.showLink);
	const linkHref = vm?.linkHref || '#';
	const isSimpleLink = Array.isArray(vm?.linkClasses)
		? vm.linkClasses.includes('modula-simple-link')
		: false;
	const linkClassName = Array.isArray(vm?.linkClasses)
		? vm.linkClasses.filter(Boolean).join(' ')
		: 'modula-item-link tile-inner';
	const linkAttrs = vm?.linkAttrs && typeof vm.linkAttrs === 'object'
		? vm.linkAttrs
		: {};

	/* Showcase has no figc overlay — always use the share FAB when socials are on. */
	const showExpandableSocials =
		!isPreview &&
		vm?.item &&
		!vm.item.hideSocials &&
		Array.isArray(vm.item.socials) &&
		vm.item.socials.length > 0;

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
			{...linkAttrs}
			className={linkClassName}
			href={linkHref}
			onMouseDown={(e) => {
				/* Avoid sticky focus ring after pointer drag/click. */
				e.preventDefault();
			}}
			onClick={(e) => {
				if (onSelect) {
					onSelect();
				}
				if (!isSimpleLink && linkHref === '#') {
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
					itemId={vm.item.id}
					socials={vm.item.socials}
					desktopCollapsed
				/>
			) : null}
		</div>
	);
}

export default memo(ShowcaseSlide);
