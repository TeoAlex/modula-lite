/**
 * Editor-only layout / visibility hints merged onto generated schema fields.
 * Does not change REST payloads; `sortIndex` + `row` control display order and composite rows.
 */

import { __ } from '@wordpress/i18n';

/**
 * Two metric controls on one row (e.g. font size + weight): 50/50 columns.
 * Default two-cell composites use asymmetric columns (narrow label / wide control); use this for control+control pairs.
 *
 * @type {{ compositeEqualColumns: true }}
 */
export const EDITOR_UI_COMPOSITE_EQUAL_PAIR = {
	compositeEqualColumns: true,
};

/**
 * @type {Record<string, { sortIndex?: number, row?: string, slot?: number, compositeHeading?: boolean, compositeStackTitle?: string, compositeEqualColumns?: boolean, advancedOnly?: boolean, compactStack?: boolean }>}
 */
export const EDITOR_UI_BY_PATH = {
	'general.type': { sortIndex: 10 },
	'general.width': { sortIndex: 20 },
	'general.height': { sortIndex: 21 },
	'general.shuffle': { sortIndex: 30 },
	'general.uploadPosition': { sortIndex: 31 },
	'general.randomFactor': {
		sortIndex: 40,
		row: 'gen-adv',
		slot: 0,
		advancedOnly: true,
	},

	'layout.gridType': { sortIndex: 12 },
	'layout.gridRowHeight': { sortIndex: 14 },
	'layout.gridJustifyLastRow': { sortIndex: 16 },
	'layout.gutter': {
		sortIndex: 20,
		row: 'lay-gut',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Gutter', 'modula-best-grid-gallery'),
	},
	'layout.tabletGutter': {
		sortIndex: 20,
		row: 'lay-gut',
		slot: 1,
		compositeHeading: true,
	},
	'layout.mobileGutter': {
		sortIndex: 20,
		row: 'lay-gut',
		slot: 2,
		compositeHeading: true,
	},
	'layout.gridImageSize': { sortIndex: 30 },
	'layout.gridImageDimensions': { sortIndex: 31 },
	'layout.gridImageCrop': { sortIndex: 32 },
	'layout.imgSize': { sortIndex: 33 },
	'layout.imgCrop': { sortIndex: 34 },

	/* Lite: only lazy load + Speed Up upsell; keep lazy first in the list. */
	'performance.lazyLoad': { sortIndex: 10 },
	'performance.enableOptimization': { sortIndex: 12 },
	'performance.thumbnailOptimization': { sortIndex: 14 },
	'performance.lightboxOptimization': { sortIndex: 16 },
	'performance.modulaSpeedHelp': { sortIndex: 18 },

	/* Loading effects: scale & in-view first (Lite), then Pro motion (rotate + slides). */
	'loadingEffects.loadedScale': { sortIndex: 10 },
	'loadingEffects.inView': { sortIndex: 20 },
	'loadingEffects.loadedRotate': { sortIndex: 30 },
	'loadingEffects.loadedHSlide': { sortIndex: 40 },
	'loadingEffects.loadedVSlide': { sortIndex: 50 },

	'captions.showGalleryTitle': { sortIndex: 100 },
	'captions.galleryTitleType': { sortIndex: 110 },
	'captions.hideTitle': { sortIndex: 200 },
	'captions.titleColor': { sortIndex: 210 },
	'captions.titleFontSize': {
		sortIndex: 220,
		row: 'cap-title-size-weight',
		slot: 0,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.titleFontWeight': {
		sortIndex: 220,
		row: 'cap-title-size-weight',
		slot: 1,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.mobileTitleFontSize': { sortIndex: 230 },
	'captions.hideDescription': { sortIndex: 300 },
	'captions.captionColor': { sortIndex: 310 },
	'captions.captionFontSize': {
		sortIndex: 320,
		row: 'cap-caption-size-weight',
		slot: 0,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.captionFontWeight': {
		sortIndex: 320,
		row: 'cap-caption-size-weight',
		slot: 1,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.mobileCaptionFontSize': { sortIndex: 340 },
	'captions.mobileCaptionCopy': { sortIndex: 350 },

	'lightbox.lightbox': { sortIndex: 10 },
	'lightbox.openOn': { sortIndex: 12 },
	'lightbox.showNavigation': { sortIndex: 15 },
	'lightbox.doubleClick': { sortIndex: 25 },
	'lightbox.loop': { sortIndex: 30 },
	'lightbox.showTitle': { sortIndex: 35 },
	'lightbox.showCaption': { sortIndex: 40 },
	'lightbox.captionPosition': { sortIndex: 45 },
	'lightbox.keyboard': { sortIndex: 55 },
	'lightbox.touch': { sortIndex: 57 },
	'lightbox.wheel': { sortIndex: 59, advancedOnly: true },
	'lightbox.enableFullscreen': { sortIndex: 65 },
	'lightbox.toolbar': { sortIndex: 70 },
	'lightbox.close': { sortIndex: 71 },
	'lightbox.thumbs': { sortIndex: 72 },
	'lightbox.download': { sortIndex: 73 },
	'lightbox.zoom': { sortIndex: 74 },
	'lightbox.downloadAllButton': { sortIndex: 75 },
	'lightbox.openFullscreen': { sortIndex: 76 },
	'lightbox.clickSlide': { sortIndex: 85, advancedOnly: true },
	'lightbox.infobar': { sortIndex: 87 },
	'lightbox.animationEffect': { sortIndex: 95, advancedOnly: true },
	'lightbox.transitionEffect': { sortIndex: 97, advancedOnly: true },
	'lightbox.showAll': { sortIndex: 100, advancedOnly: true },
	'lightbox.showThumbnails': { sortIndex: 105 },
	'lightbox.thumbsPosition': { sortIndex: 107 },
	'lightbox.backgroundColor': { sortIndex: 115, advancedOnly: true },

	/* Social: section heading, compact provider + email rows, then icon options. */
	'social.enableSocial': { sortIndex: 10 },
	'social.enableFacebook': { sortIndex: 20, compactStack: true },
	'social.enableTwitter': { sortIndex: 30, compactStack: true },
	'social.enableLinkedin': { sortIndex: 40, compactStack: true },
	'social.enablePinterest': { sortIndex: 50, compactStack: true },
	'social.enableWhatsapp': { sortIndex: 60, compactStack: true },
	'social.enableEmail': { sortIndex: 70, compactStack: true },
	'social.emailSubject': { sortIndex: 80, compactStack: true },
	'social.emailMessage': { sortIndex: 90, compactStack: true },
	'social.socialDesktopCollapsed': { sortIndex: 100 },
	'social.socialIconColor': { sortIndex: 110 },
	'social.socialIconSize': {
		sortIndex: 120,
		row: 'social-icon-metrics',
		slot: 0,
		compositeEqualColumns: true,
	},
	'social.socialIconPadding': {
		sortIndex: 120,
		row: 'social-icon-metrics',
		slot: 1,
		compositeEqualColumns: true,
	},

	'pagination.enablePagination': { sortIndex: 10000 },
	'pagination.enableInfiniteScroll': { sortIndex: 10010 },
	'pagination.enableLoadMore': { sortIndex: 10020 },
	'deeplink.modulaDeeplink': { sortIndex: 10 },
	'deeplink.customLinkName': { sortIndex: 20 },

	'comments.commentStatus': { sortIndex: 10 },
	'comments.toggleComments': { sortIndex: 20 },
	'comments.startCollapsed': { sortIndex: 30 },

	'instagram.syncWithInstagram': { sortIndex: 10 },

	'proofing.imageProofing': { sortIndex: 10 },
	'proofing.minSelection': { sortIndex: 20 },
	'proofing.maxSelection': { sortIndex: 30 },
	'proofing.loginRejectionNotice': { sortIndex: 40 },
	'proofing.showLoginLink': { sortIndex: 50 },
	'proofing.expireRejectionNotice': { sortIndex: 60 },
	'proofing.expireLinkToPage': { sortIndex: 70 },
	'proofing.expireLinkToPageUrl': { sortIndex: 80 },

	'slideshow.enableSlideshow': { sortIndex: 10000 },
	'slideshow.enableAutoplay': { sortIndex: 10010 },
	'slideshow.pauseOnHover': { sortIndex: 10020 },
	'slideshow.slideshowSpeed': { sortIndex: 10030 },
	'pagination.maxImagesCount': {
		sortIndex: 10030,
		row: 'pag-max-images',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Max images count', 'modula-best-grid-gallery'),
		compositeEqualColumns: true,
	},
	'pagination.maxImagesCountMobile': {
		sortIndex: 10030,
		row: 'pag-max-images',
		slot: 1,
		compositeEqualColumns: true,
	},
	'pagination.paginationNumber': { sortIndex: 10040 },
	'pagination.paginationColor': { sortIndex: 10050, compactStack: true },
	'pagination.activePaginationColor': {
		sortIndex: 10060,
		compactStack: true,
	},
	'pagination.paginationPosition': { sortIndex: 10070 },

	'video.playlistPosition': { sortIndex: 10020 },

	'passwordProtect.enablePassword': { sortIndex: 10 },
	'passwordProtect.password': { sortIndex: 20 },
	'passwordProtect.passwordProtectText': { sortIndex: 30 },
	'passwordProtect.passwordProtectUsername': { sortIndex: 40 },

	'protection.protection': { sortIndex: 10 },
	'protection.blurProtection': { sortIndex: 20 },
	'protection.urlProtection': { sortIndex: 30 },

	'exif.enableExif': { sortIndex: 10 },
	'exif.exifCamera': { sortIndex: 20 },
	'exif.exifLens': { sortIndex: 30 },
	'exif.exifShutterSpeed': { sortIndex: 40 },
	'exif.exifAperture': { sortIndex: 50 },
	'exif.exifFocalLength': { sortIndex: 60 },
	'exif.exifIso': { sortIndex: 70 },
	'exif.exifDate': { sortIndex: 80 },

	'licensing.imageLicensing': { sortIndex: 10 },
	'licensing.displayWithDescription': { sortIndex: 20 },
	'licensing.showOnLightbox': { sortIndex: 30 },

	'watermark.enableWatermark': { sortIndex: 10 },
	'watermark.customSettingsWatermark': { sortIndex: 20 },
	'watermark.watermarkImage': { sortIndex: 30 },
	'watermark.watermarkPosition': { sortIndex: 40 },
	'watermark.watermarkMargin': { sortIndex: 50 },
	'watermark.watermarkImageDimensionWidth': {
		sortIndex: 60,
		row: 'watermark-dim',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __(
			'Watermark size (px)',
			'modula-best-grid-gallery'
		),
		compositeEqualColumns: true,
	},
	'watermark.watermarkImageDimensionHeight': {
		sortIndex: 60,
		row: 'watermark-dim',
		slot: 1,
		compositeEqualColumns: true,
	},
	'watermark.watermarkEnableBackup': { sortIndex: 70 },
	'watermark.watermarkApplyToExistingImages': { sortIndex: 80 },
	'watermark.watermarkRemoveWatermark': { sortIndex: 90 },

	'download.enableDownload': { sortIndex: 10 },
	'download.downloadImageSizes': { sortIndex: 20 },
	'download.downloadGalleryButton': { sortIndex: 30 },
	'download.downloadAllGalleryButton': { sortIndex: 40 },
	'download.downloadAllColor': { sortIndex: 50 },
	'download.downloadAllBackgroundColor': { sortIndex: 55 },
	'download.downloadAllHposition': { sortIndex: 60 },
	'download.downloadAllPosition': { sortIndex: 65 },
	'download.downloadAllLabel': { sortIndex: 70 },
	'download.downloadAllGalleryButtonIcon': { sortIndex: 75 },
	'download.downloadAllGalleryIconColor': { sortIndex: 80 },
	'download.customZipName': { sortIndex: 85 },

	'zoom.enableZoom': { sortIndex: 10 },
	'zoom.zoomOnHover': { sortIndex: 20 },
	'zoom.zoomType': { sortIndex: 30 },
	'zoom.zoomEffect': { sortIndex: 40 },
	'zoom.zoomWindowPosition': { sortIndex: 50 },
	'zoom.zoomWindowSize': { sortIndex: 60 },
	'zoom.zoomLensSize': { sortIndex: 70 },
	'zoom.zoomLensShape': { sortIndex: 80 },
	'zoom.zoomTintColor': { sortIndex: 90, compactStack: true },
	'zoom.zoomTintOpacity': { sortIndex: 100, compactStack: true },

	/* Responsive: one toggle; grid = column breakpoints, slider = carousel breakpoints (see slider.*). */
	'responsive.enableResponsive': {
		sortIndex: 10,
	},

	/* Slider: image size → custom dimensions + crop (sort before other slider fields using default _orig). */
	'slider.imageSize': { sortIndex: 20 },
	'slider.imageDimensions': { sortIndex: 21 },
	'slider.imageCrop': { sortIndex: 22 },

	/* Slider: tablet/mobile slides — after core slider options (sortIndex > 10000 + default _orig). */
	'slider.tabletSlides': {
		sortIndex: 10200,
		row: 'slider-resp-tablet',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Tablet', 'modula-best-grid-gallery'),
		compositeEqualColumns: true,
	},
	'slider.tabletScrolls': {
		sortIndex: 10200,
		row: 'slider-resp-tablet',
		slot: 1,
		compositeEqualColumns: true,
	},
	'slider.mobileSlides': {
		sortIndex: 10210,
		row: 'slider-resp-mobile',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Mobile', 'modula-best-grid-gallery'),
		compositeEqualColumns: true,
	},
	'slider.mobileScrolls': {
		sortIndex: 10210,
		row: 'slider-resp-mobile',
		slot: 1,
		compositeEqualColumns: true,
	},
};
