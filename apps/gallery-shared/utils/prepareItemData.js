/**
 * Modula Gallery - Prepare item data for rendering (same structure as RenderManager)
 *
 * @package
 */

import { isEmbeddedGalleryItemRow } from './embeddedGalleryItemKinds';

const SOCIAL_TYPES = [
	{ key: 'enableTwitter', type: 'twitter', label: 'Share on X' },
	{ key: 'enableFacebook', type: 'facebook', label: 'Share on Facebook' },
	{ key: 'enableWhatsapp', type: 'whatsapp', label: 'Share on Whatsapp' },
	{ key: 'enablePinterest', type: 'pinterest', label: 'Share on Pinterest' },
	{ key: 'enableLinkedin', type: 'linkedin', label: 'Share on LinkedIn' },
	{ key: 'enableEmail', type: 'email', label: 'Share by Email' },
];

function prepareSocials(itemData, config) {
	const socials = [];
	SOCIAL_TYPES.forEach((social) => {
		if (config[social.key]) {
			socials.push({
				type: social.type,
				label: social.label,
				icon: '',
			});
		}
	});
	return socials;
}

/**
 * Raw item shape from the frontend (shortcode/API).
 *
 * @typedef {Object} RawGalleryItem
 * @property {number}                                                id
 * @property {string}                                                [title]
 * @property {string}                                                [description]
 * @property {string}                                                [alt]
 * @property {string}                                                [src]             - Image src (often empty; fallback: thumbnail, then url)
 * @property {string}                                                [thumbnail]
 * @property {string}                                                [url]             - Full-size image URL (used when src/thumbnail empty)
 * @property {string}                                                [srcset]
 * @property {string}                                                [sizes]
 * @property {{ type?: string, srcset?: string, srcSet?: string }[]} [pictureSources]  - Optional Wix-style sources (e.g. image/webp + image/jpeg with 1x/2x)
 * @property {string}                                                [valign]
 * @property {string}                                                [halign]
 * @property {boolean}                                               [hideTitle]
 * @property {boolean}                                               [hideDescription]
 * @property {boolean}                                               [hideSocials]
 * @property {boolean|number}                                        [lazyLoad]
 * @property {string[]}                                              [itemClasses]
 * @property {Object[]}                                              [itemAttributes]
 * @property {string[]}                                              [linkClasses]
 * @property {Object}                                                [linkAttributes]  - e.g. data-image-id, role, data-thumb
 * @property {string[]}                                              [imgClasses]
 * @property {Object}                                                [imgAttributes]   - e.g. data-valign, data-halign, alt, data-full, title, data-download-filename
 * @property {number}                                                [width]           - For grid/custom-grid/creative-gallery
 * @property {number}                                                [height]
 */

/**
 * Normalize raw item data for GalleryItem (same as RenderManager.prepareItemData).
 *
 * @param {RawGalleryItem} itemData - Raw item from store
 * @param {Object}         config   - Gallery config from store
 * @return {Object} Prepared item
 */
export function prepareItemData(itemData, config) {
	const isEmbedded = isEmbeddedGalleryItemRow(itemData);
	// Pro / external video rows may use id 0 (no attachment); 0 is valid.
	// Embedded v2 tiles use string UUID `id` / `embeddedId`.
	if (
		!itemData ||
		((itemData.id === undefined ||
			itemData.id === null ||
			itemData.id === '') &&
			!isEmbedded)
	) {
		return null;
	}

	const rowId = isEmbedded
		? itemData.embeddedId || itemData.id
		: itemData.id;
	const item = {
		id: rowId,
		title: itemData.title || '',
		description: itemData.description || itemData.caption || '',
		alt: itemData.alt || itemData.title || '',
		lightbox: config.lightbox || 'fancybox',
		hideTitle: itemData.hideTitle || config.hideTitle || false,
		hideDescription:
			itemData.hideDescription || config.hideDescription || false,
		hideSocials:
			itemData.hideSocials ||
			!config.enableSocial ||
			config.socialDesktopCollapsed ||
			false,
		lazyLoad: itemData.lazyLoad || config.lazyLoad || false,

		itemClasses: itemData.itemClasses || ['modula-item'],
		itemAttributes: itemData.itemAttributes || {},

		linkClasses: itemData.linkClasses || ['tile-inner', 'modula-item-link'],
		linkAttributes: {
			'data-image-id': isEmbedded ? '' : itemData.id,
			role: 'button',
			...(itemData.linkAttributes || itemData.link_attributes || {}),
		},

		imgClasses:
			itemData.imgClasses ||
			(isEmbedded
				? ['pic', 'modula-embedded-pic']
				: ['pic', `wp-image-${itemData.id}`]),
		imgAttributes: (() => {
			const base = {
				'data-valign': itemData.valign || 'middle',
				'data-halign': itemData.halign || 'center',
				...(itemData.imgAttributes || {}),
			};
			const fx = itemData.focal_x;
			const fy = itemData.focal_y;
			if (
				fx !== undefined &&
				fx !== null &&
				fx !== '' &&
				fy !== undefined &&
				fy !== null &&
				fy !== ''
			) {
				const nx = Number(fx);
				const ny = Number(fy);
				if (Number.isFinite(nx) && Number.isFinite(ny)) {
					base['data-focal-x'] = String(Math.min(1, Math.max(0, nx)));
					base['data-focal-y'] = String(Math.min(1, Math.max(0, ny)));
				}
			}
			const fcx = itemData.focal_crop_x;
			const fcy = itemData.focal_crop_y;
			const fcw = itemData.focal_crop_w;
			const fch = itemData.focal_crop_h;
			if (
				fcx !== undefined &&
				fcx !== null &&
				fcx !== '' &&
				fcy !== undefined &&
				fcy !== null &&
				fcy !== '' &&
				fcw !== undefined &&
				fcw !== null &&
				fcw !== '' &&
				fch !== undefined &&
				fch !== null &&
				fch !== ''
			) {
				const nx = Number(fcx);
				const ny = Number(fcy);
				const nw = Number(fcw);
				const nh = Number(fch);
				if (
					Number.isFinite(nx) &&
					Number.isFinite(ny) &&
					Number.isFinite(nw) &&
					Number.isFinite(nh) &&
					nw > 0 &&
					nh > 0
				) {
					base['data-focal-crop-x'] = String(
						Math.min(1, Math.max(0, nx))
					);
					base['data-focal-crop-y'] = String(
						Math.min(1, Math.max(0, ny))
					);
					base['data-focal-crop-w'] = String(
						Math.min(1, Math.max(1e-6, nw))
					);
					base['data-focal-crop-h'] = String(
						Math.min(1, Math.max(1e-6, nh))
					);
				}
			}
			return base;
		})(),

		image: {
			src: itemData.src || itemData.thumbnail || itemData.url || '',
			alt: itemData.alt || itemData.title || '',
			srcset: itemData.srcset || '',
			sizes: itemData.sizes || '',
		},

		socials: prepareSocials(itemData, config),
	};

	if (config.type === 'slider' || config.type === 'story') {
		if (!item.itemClasses.includes('f-carousel__slide')) {
			item.itemClasses.push('f-carousel__slide');
		}
		if (config.sliderThumbsEnabled) {
			const thumbSrc =
				itemData.thumbnail || itemData.src || itemData.url || '';
			if (thumbSrc) {
				item.itemAttributes = {
					...item.itemAttributes,
					'data-thumb-src': thumbSrc,
				};
			}
		}
	}

	if (
		config.type === 'custom-grid' ||
		config.type === 'creative-gallery' ||
		config.type === 'grid' ||
		config.type === 'uniform-grid'
	) {
		if (itemData.width) {
			item.itemAttributes['data-width'] = itemData.width;
		}
		if (itemData.height) {
			item.itemAttributes['data-height'] = itemData.height;
		}
	}

	return item;
}
