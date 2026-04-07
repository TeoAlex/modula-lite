/**
 * Modula Gallery - Map grouped settings (v2 JSON) to flat config for the UI.
 * Frontend reads settings (grouped) and derives the config shape components expect.
 *
 * @package
 */

import {
	PARALLAX_MOTION_PRESET_DEFAULT,
	PARALLAX_MOTION_PRESET_IDS,
} from './parallaxMasonryPresets';
import { sliderSettingsToCarousel } from './sliderSettingsToCarousel';
import { storySettingsToCarousel } from './storySettingsToCarousel';
import { resolveUniformGridTileAspect } from './uniformGridTileAspect';

/**
 * Build flat config from grouped settings (modula_settings_v2 shape).
 * Same semantics as backend grouped schema for type, columns, gutter, etc.
 *
 * @param {Object} settings - Grouped settings { general, layout, lightbox, responsive, social, captions, ... }
 * @param {Object} opts     - Optional { inView?: boolean }
 * @return {Object} Config object (type, columns, gutter, grid_type, rowHeight, lightbox, ...)
 */

/**
 * Parallax overlay: on only when backend sends a clear “on” (missing/undefined = off).
 * @param raw
 */
export function isParallaxOverlayOn(raw) {
	if (raw === true || raw === 1 || raw === '1') {
		return true;
	}
	if (typeof raw === 'string' && raw.toLowerCase().trim() === 'true') {
		return true;
	}
	return false;
}

export function settingsToConfig(settings, opts = {}) {
	if (!settings || typeof settings !== 'object') {
		return {};
	}

	const general = settings.general || {};
	const layout = settings.layout || {};
	const lightbox = settings.lightbox || {};
	const responsive = settings.responsive || {};
	const social = settings.social || {};
	const captions = settings.captions || {};
	const loadingEffects = settings.loadingEffects || {};
	const performance = settings.performance || {};
	const slider = settings.slider || {};
	const story = settings.story || {};
	/**
	 * Parallax masonry hero (future v2 group). Backend not wired yet — keys documented for out-of-the-box use.
	 * @typedef {Object} ParallaxMasonrySettings
	 * @property {boolean|string|number} [enableOverlay]   - opt-in: true / 1 / '1' / 'true' = on; absent = off
	 * @property {string}                [overlayGradient] - full CSS `background` value (e.g. linear-gradient opaque → transparent)
	 * @property {string}                [caption]         - center title (gallery title)
	 * @property {string}                [motionPreset]    - 'calm' | 'balanced' | 'dynamic'
	 */
	const parallaxMasonry = settings.parallaxMasonry || {};
	const motionPresetRaw =
		typeof parallaxMasonry.motionPreset === 'string'
			? parallaxMasonry.motionPreset.trim().toLowerCase()
			: '';
	const parallaxMotionPreset = PARALLAX_MOTION_PRESET_IDS.includes(
		motionPresetRaw
	)
		? motionPresetRaw
		: PARALLAX_MOTION_PRESET_DEFAULT;

	const uniformTile = resolveUniformGridTileAspect(
		layout.uniformGridTileAspect,
		layout.uniformGridTileAspectCustom
	);
	const DEFAULT_PARALLAX_OVERLAY_BG =
		'linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.15) 72%, rgba(0,0,0,0) 100%)';

	const type = general.type || 'creative-gallery';
	let gridType = layout.gridType || 'automatic';
	if (type === 'justified-grid' || type === 'parallax-masonry') {
		gridType = 'automatic';
	}

	let columns = 12;
	if (
		type === 'grid' &&
		gridType !== '' &&
		gridType !== 'automatic' &&
		!Number.isNaN(Number(gridType))
	) {
		columns = Math.min(12, Math.max(1, parseInt(gridType, 10)));
	} else if (type === 'parallax-masonry') {
		/* Same idea as MasonryLayout columnsCount: gridType 1–12 or default 3 */
		let mc = 3;
		if (
			layout.gridType &&
			layout.gridType !== 'automatic' &&
			!Number.isNaN(parseInt(layout.gridType, 10))
		) {
			const g = parseInt(layout.gridType, 10);
			if (g >= 1 && g <= 12) {
				mc = g;
			}
		}
		columns = mc;
	} else if (type === 'uniform-grid') {
		/* Equal cell grid: column count from manual grid type (2–12), else default 4 */
		let uc = 4;
		if (
			layout.gridType &&
			layout.gridType !== 'automatic' &&
			!Number.isNaN(parseInt(layout.gridType, 10))
		) {
			const g = parseInt(layout.gridType, 10);
			if (g >= 2 && g <= 12) {
				uc = g;
			}
		}
		columns = uc;
	}

	// Use fallback only when missing; 0 is valid (backend used to send false for 0).
	const gutter = Number(layout.gutter);
	const tabletGutter = Number(layout.tabletGutter);
	const mobileGutter = Number(layout.mobileGutter);
	const gutterNum = Number.isFinite(gutter) ? gutter : 10;
	const tabletGutterNum = Number.isFinite(tabletGutter)
		? tabletGutter
		: gutterNum;
	const mobileGutterNum = Number.isFinite(mobileGutter)
		? mobileGutter
		: gutterNum;

	const heightArr = Array.isArray(general.height)
		? general.height
		: [800, 800, 800];
	const h0 = parseInt(heightArr[0] ?? 800, 10);
	const h1 = parseInt(heightArr[1] ?? h0, 10);
	const h2 = parseInt(heightArr[2] ?? h0, 10);

	let lb = lightbox.lightbox || 'fancybox';
	if (
		type === 'slider' &&
		slider.lightbox !== undefined &&
		slider.lightbox !== ''
	) {
		lb = slider.lightbox;
	}
	// Allow host to override via global (e.g. modula_disable_lightboxes)
	if (
		typeof window !== 'undefined' &&
		window.ModulaDisableLightboxes &&
		!['no-link', 'direct', 'external-url', 'attachment-page'].includes(lb)
	) {
		lb = 'fancybox';
	}

	const inViewPermitted = [
		'custom-grid',
		'creative-gallery',
		'grid',
		'justified-grid',
		'parallax-masonry',
		'uniform-grid',
	];
	const inView =
		(opts.inView ?? !!loadingEffects.inView) &&
		inViewPermitted.includes(type);

	const lazyLoadFlag = performance.lazyLoad !== false ? 1 : 0;

	/** @type {Object|null} */
	let sliderCarousel = null;
	if (type === 'slider') {
		sliderCarousel = sliderSettingsToCarousel(settings);
	}

	/** @type {Object|null} */
	let storyCarousel = null;
	if (type === 'story') {
		storyCarousel = storySettingsToCarousel(settings);
	}

	/** Pro: slider_image_info / slider_image_info_position (item template + caption hooks). */
	const sliderImageInfo =
		type === 'slider' &&
		(slider.imageInfo === true ||
			slider.imageInfo === 1 ||
			slider.imageInfo === '1');
	const sliderImageInfoPosition =
		typeof slider.imageInfoPosition === 'string' &&
		slider.imageInfoPosition.trim() !== ''
			? slider.imageInfoPosition.trim()
			: 'bot_outside';

	return {
		type,
		columns,
		grid_type: gridType,
		gutter: gutterNum,
		desktopGutter: gutterNum,
		tabletGutter: tabletGutterNum,
		mobileGutter: mobileGutterNum,
		enableResponsive: responsive.enableResponsive ? 1 : 0,
		tabletColumns: parseInt(responsive.tabletColumns ?? 2, 10),
		mobileColumns: parseInt(responsive.mobileColumns ?? 1, 10),
		height: h0,
		desktopHeight: h0,
		tabletHeight: h1,
		mobileHeight: h2,
		lightbox: lb,
		lightboxOpts: {},
		enableSocial: !!social.enableSocial,
		enableTwitter: !!social.enableTwitter,
		enableFacebook: !!social.enableFacebook,
		enableWhatsapp: !!social.enableWhatsapp,
		enablePinterest: !!social.enablePinterest,
		enableLinkedin: !!social.enableLinkedin,
		enableEmail: !!social.enableEmail,
		socialDesktopCollapsed: !!social.socialDesktopCollapsed,
		hideTitle: !!captions.hideTitle,
		hideDescription: !!captions.hideDescription,
		lazyLoad: lazyLoadFlag,
		randomFactor: parseInt(general.randomFactor ?? 50, 10) / 100,
		inView,
		email_subject: social.emailSubject || '',
		email_message: social.emailMessage || '',
		rowHeight: (() => {
			const raw = layout.gridRowHeight;
			if (raw === undefined || raw === null || raw === '') {
				return null;
			}
			const n = parseInt(raw, 10);
			return Number.isFinite(n) ? n : null;
		})(),
		lastRow: layout.gridJustifyLastRow || 'justify',
		/** Parallax masonry: show dimming/gradient overlay */
		parallaxOverlayEnabled: isParallaxOverlayOn(
			parallaxMasonry.enableOverlay
		),
		/** Parallax masonry: CSS background for overlay (gradient opaque → transparent) */
		parallaxOverlayBackground:
			typeof parallaxMasonry.overlayGradient === 'string' &&
			parallaxMasonry.overlayGradient.trim() !== ''
				? parallaxMasonry.overlayGradient.trim()
				: DEFAULT_PARALLAX_OVERLAY_BG,
		/** Parallax masonry: center caption (gallery title); also check metadata.galleryTitle in layout */
		parallaxCaption:
			typeof parallaxMasonry.caption === 'string'
				? parallaxMasonry.caption.trim()
				: '',
		parallaxMotionPreset,
		sliderCarousel,
		/** Fancyapps Carousel options for story layout */
		storyCarousel,
		/** Story-only options (e.g. iframe advance); v2 `settings.story` */
		story:
			type === 'story'
				? {
						videoIframeAdvanceMs: story.videoIframeAdvanceMs,
					}
				: undefined,
		/** Fancyapps Thumbs plugin: slider + syncing + single slide (see sliderSettingsToCarousel) */
		sliderThumbsEnabled:
			type === 'slider' && sliderCarousel
				? !!sliderCarousel.useThumbsPlugin
				: false,
		sliderImageInfo,
		sliderImageInfoPosition,
		/** Uniform grid: CSS aspect-ratio value for `.modula-uniform-grid__cell` (e.g. `1 / 1`). */
		uniformGridAspectCss: uniformTile.css,
	};
}
