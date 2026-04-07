import { useEffect, useRef } from '@wordpress/element';
import { useForm } from '@tanstack/react-form';
import { captionToPlainString } from '../utils/captionToPlainString';
import { useWpMediaAttachmentQuery } from '../query/useWpMediaAttachmentQuery';

const EMPTY_VALUES = {
	title: '',
	alt: '',
	description: '',
	link: '',
	target: '0',
	halign: 'center',
	valign: 'middle',
	filters: '',
	togglelightbox: '0',
	hide_title: '0',
	video_url: '',
	video_thumbnail: '',
	autoplay_thumbnail: 'inherit',
	autoplay_lightbox: 'inherit',
	loop_video: 'inherit',
	exif_camera: '',
	exif_lens: '',
	exif_focal_length: '',
	exif_shutter_speed: '',
	exif_aperture: '',
	exif_iso: '',
	exif_date: '',
};

function triStateFromItem(v, fallback) {
	if (v === undefined || v === null || v === '') {
		return fallback;
	}
	const s = String(v).toLowerCase();
	if (s === 'inherit' || s === 'on' || s === 'off') {
		return s;
	}
	return fallback;
}

/**
 * @param {Object|null} item Redux gallery row.
 * @return {typeof EMPTY_VALUES}
 */
export function defaultImageMetadataValuesFromItem(item) {
	if (!item) {
		return { ...EMPTY_VALUES };
	}
	return buildValuesFromItem(item);
}

/**
 * @param {Object} item
 * @return {typeof EMPTY_VALUES}
 */
function buildValuesFromItem(item) {
	return {
		...EMPTY_VALUES,
		title: item.title || '',
		alt: item.alt || '',
		description:
			captionToPlainString(item.description) ||
			captionToPlainString(item.caption) ||
			'',
		link: item.link || '',
		target: String(item.target ?? '0'),
		halign: item.halign || 'center',
		valign: item.valign || 'middle',
		filters: item.filters || '',
		togglelightbox: String(item.togglelightbox ?? '0'),
		hide_title: String(item.hide_title ?? '0'),
		video_url: item.video_url || '',
		video_thumbnail:
			item.video_thumbnail ||
			item.videoThumbnailUrl ||
			item.video_thumbnail_url ||
			'',
		autoplay_thumbnail: triStateFromItem(
			item.autoplay_thumbnail,
			'inherit'
		),
		autoplay_lightbox: triStateFromItem(item.autoplay_lightbox, 'inherit'),
		loop_video: triStateFromItem(item.loop_video, 'inherit'),
		exif_camera: item.exif_camera || '',
		exif_lens: item.exif_lens || '',
		exif_focal_length: item.exif_focal_length || '',
		exif_shutter_speed: item.exif_shutter_speed || '',
		exif_aperture: item.exif_aperture || '',
		exif_iso: item.exif_iso || '',
		exif_date: item.exif_date || '',
	};
}

/**
 * @param {typeof EMPTY_VALUES} prev
 * @param {Object}              m    WP media REST object.
 * @param {Object|null}         item
 * @return {typeof EMPTY_VALUES}
 */
function mergeWpMediaTitleAltDescription(prev, m, item) {
	const titleFromMedia =
		(typeof m.title === 'object' && m.title?.rendered
			? m.title.rendered
			: m.title) ||
		item?.title ||
		'';
	return {
		...prev,
		title: titleFromMedia,
		alt: m.alt_text || item?.alt || '',
		description:
			captionToPlainString(m.caption) ||
			captionToPlainString(item?.description) ||
			captionToPlainString(item?.caption) ||
			'',
	};
}

/**
 * TanStack Form for image metadata modal + WP media hydration via TanStack Query.
 *
 * @param {boolean}     isOpen
 * @param {number|null} storeIndex
 * @param {Object|null} item
 * @param {number}      attachmentId
 */
export function useImageMetadataForm(isOpen, storeIndex, item, attachmentId) {
	const itemRef = useRef(item);
	itemRef.current = item;

	const mediaQuery = useWpMediaAttachmentQuery(attachmentId, {
		enabled: isOpen && Boolean(attachmentId),
	});

	const form = useForm({
		defaultValues: EMPTY_VALUES,
	});

	const itemFingerprint =
		isOpen &&
		item &&
		!item.editorPageBreak &&
		storeIndex !== null &&
		storeIndex !== undefined
			? `${storeIndex}:${item.id}`
			: '';

	const itemFingerprintRef = useRef(/** @type {string|null} */ (null));
	if (itemFingerprint !== itemFingerprintRef.current) {
		itemFingerprintRef.current = itemFingerprint;
		if (itemFingerprint) {
			const row = itemRef.current;
			if (row) {
				queueMicrotask(() => {
					form.reset(buildValuesFromItem(row));
				});
			}
		}
	}

	useEffect(() => {
		if (
			!mediaQuery.isSuccess ||
			!mediaQuery.data ||
			Number(mediaQuery.data.id) !== attachmentId
		) {
			return;
		}
		// Base must come from the gallery row, not form.state: `reset` from the
		// fingerprint effect may not have flushed before this effect runs, so
		// `form.state.values` can still be EMPTY_VALUES and would wipe toggles.
		const base = defaultImageMetadataValuesFromItem(itemRef.current);
		const merged = mergeWpMediaTitleAltDescription(
			base,
			mediaQuery.data,
			itemRef.current
		);
		form.reset(merged);
	}, [mediaQuery.isSuccess, mediaQuery.dataUpdatedAt, attachmentId, form]);

	return { form, mediaQuery };
}
