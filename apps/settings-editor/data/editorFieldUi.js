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
 * @type {Record<string, { sortIndex?: number, row?: string, slot?: number, compositeHeading?: boolean, compositeStackTitle?: string, compositeEqualColumns?: boolean, compositeStackColumns?: boolean, compositeDividerBefore?: boolean, compactStack?: boolean, suppressFieldControlHelp?: boolean }>}
 */
export const EDITOR_UI_BY_PATH = {
	'general.type': { sortIndex: 10 },
	'general.width': { sortIndex: 20 },
	'general.height': { sortIndex: 21 },
	'general.shuffle': { sortIndex: 99 },
	'general.uploadPosition': { sortIndex: 31 },
	'general.randomFactor': {
		sortIndex: 40,
		row: 'gen-adv',
		slot: 0,
	},
	'polaroid.randomFactor': {
		sortIndex: 5,
	},
	'polaroid.uniformSize': {
		sortIndex: 23,
	},
	'polaroid.uniformColumns': {
		sortIndex: 24,
	},

	'polaroid.rotationMax': { sortIndex: 10 },
	'polaroid.scatterMax': { sortIndex: 20 },
	'polaroid.showPin': { sortIndex: 30 },
	'polaroid.framePadding': {
		sortIndex: 40,
		row: 'polaroid-frame',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Polaroid frame', 'modula-best-grid-gallery'),
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'polaroid.chinHeight': {
		sortIndex: 40,
		row: 'polaroid-frame',
		slot: 1,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},

	'layout.gridType': { sortIndex: 12 },
	'layout.uniformGridTileAspect': { sortIndex: 13 },
	'layout.uniformGridTileAspectCustom': { sortIndex: 14 },
	'layout.fitGridImageAlign': { sortIndex: 16 },
	'layout.gridRowHeight': { sortIndex: 15 },
	'layout.gridJustifyLastRow': { sortIndex: 17 },
	'layout.gutter': {
		sortIndex: 20,
		row: 'lay-gut',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Gutter', 'modula-best-grid-gallery'),
		suppressFieldControlHelp: true,
	},
	'layout.tabletGutter': {
		sortIndex: 20,
		row: 'lay-gut',
		slot: 1,
		compositeHeading: true,
		suppressFieldControlHelp: true,
	},
	'layout.mobileGutter': {
		sortIndex: 20,
		row: 'lay-gut',
		slot: 2,
		compositeHeading: true,
		suppressFieldControlHelp: true,
	},
	'layout.gridImageSize': { sortIndex: 30 },
	'layout.gridImageDimensions': { sortIndex: 31 },
	'layout.gridImageCrop': { sortIndex: 32 },
	'layout.parallaxOverlayEnabled': { sortIndex: 35 },
	'layout.parallaxOverlayBackground': { sortIndex: 36 },
	'layout.parallaxCaption': { sortIndex: 37 },
	'layout.parallaxMotionPreset': { sortIndex: 38 },

	/* Style: compact pairs for border/shadow controls. */
	'style.borderRadius': { sortIndex: 10 },
	'style.borderSize': {
		sortIndex: 20,
		row: 'style-border',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Border', 'modula-best-grid-gallery'),
		compositeStackColumns: true,
	},
	'style.borderColor': {
		sortIndex: 20,
		row: 'style-border',
		slot: 1,
	},
	'style.shadowSize': {
		sortIndex: 30,
		row: 'style-shadow',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Shadow', 'modula-best-grid-gallery'),
		compositeStackColumns: true,
	},
	'style.shadowColor': {
		sortIndex: 30,
		row: 'style-shadow',
		slot: 1,
	},

	/* Lite: only lazy load + Speed Up upsell; keep lazy first in the list. */
	'performance.lazyLoad': { sortIndex: 10 },
	'performance.enableOptimization': { sortIndex: 12 },
	'performance.thumbnailOptimization': { sortIndex: 14 },
	'performance.lightboxOptimization': { sortIndex: 16 },
	'performance.modulaSpeedHelp': { sortIndex: 18 },

	/* Loading effects: in-view toggle first, then scale & motion sliders. */
	'loadingEffects.inView': { sortIndex: 10 },
	'loadingEffects.loadedScale': { sortIndex: 20 },
	'loadingEffects.loadedRotate': { sortIndex: 30 },
	'loadingEffects.loadedHSlide': { sortIndex: 40 },
	'loadingEffects.loadedVSlide': { sortIndex: 50 },

	'hover.cursor': { sortIndex: 40 },
	'hover.dimOverlay': { sortIndex: 45 },
	'hover.hoverColor': { sortIndex: 46 },
	'hover.hoverOpacity': { sortIndex: 47 },
	'hover.uploadCursor': { sortIndex: 55 },

	'captions.hideGalleryTitle': { sortIndex: 100 },
	'captions.galleryTitleType': { sortIndex: 110 },
	'captions.contentPlacement': {
		sortIndex: 150,
		compositeStackTitle: __('Content position', 'modula-best-grid-gallery'),
	},
	'captions.compactCaptionPopover': { sortIndex: 152 },
	'captions.compactCaptionMinSize': { sortIndex: 153 },
	'captions.belowImageAlignment': { sortIndex: 155 },
	'captions.belowImageSpacing': { sortIndex: 156 },
	'captions.belowImagePadding': { sortIndex: 157 },
	'captions.hideTitle': {
		sortIndex: 170,
		compositeStackTitle: __('Image title', 'modula-best-grid-gallery'),
	},
	'captions.titleColor': { sortIndex: 175 },
	'captions.titleFontSize': {
		sortIndex: 180,
		row: 'cap-title-size-weight',
		slot: 0,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.titleFontWeight': {
		sortIndex: 180,
		row: 'cap-title-size-weight',
		slot: 1,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.mobileTitleFontSize': { sortIndex: 185 },
	'captions.hideDescription': {
		sortIndex: 200,
		compositeStackTitle: __('Image caption', 'modula-best-grid-gallery'),
	},
	'captions.captionColor': { sortIndex: 205 },
	'captions.captionFontSize': {
		sortIndex: 210,
		row: 'cap-caption-size-weight',
		slot: 0,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.captionFontWeight': {
		sortIndex: 210,
		row: 'cap-caption-size-weight',
		slot: 1,
		...EDITOR_UI_COMPOSITE_EQUAL_PAIR,
	},
	'captions.mobileCaptionFontSize': { sortIndex: 215 },
	'captions.mobileCaptionCopy': { sortIndex: 350 },

	'lightbox.lightbox': { sortIndex: 10 },
	'lightbox.openOn': { sortIndex: 12 },
	'lightbox.showNavigation': { sortIndex: 15 },
	'lightbox.doubleClick': { sortIndex: 25 },
	'lightbox.loop': { sortIndex: 30 },
	'lightbox.showTitle': { sortIndex: 35 },
	'lightbox.showCaption': { sortIndex: 40 },
	'lightbox.captionPosition': { sortIndex: 45 },
	'lightbox.enableFullscreen': { sortIndex: 65 },
	'lightbox.toolbar': { sortIndex: 70 },
	'lightbox.close': { sortIndex: 71 },
	'lightbox.thumbs': { sortIndex: 72 },
	'lightbox.download': { sortIndex: 73 },
	'lightbox.zoom': { sortIndex: 74 },
	'lightbox.share': { sortIndex: 75 },
	'lightbox.downloadAllButton': { sortIndex: 76 },
	'lightbox.openFullscreen': { sortIndex: 102 },
	'lightbox.clickSlide': { sortIndex: 85 },
	'lightbox.infobar': { sortIndex: 87 },
	'lightbox.animationEffect': { sortIndex: 95 },
	'lightbox.transitionEffect': { sortIndex: 97 },
	'lightbox.showAll': { sortIndex: 100 },
	'lightbox.showThumbnails': { sortIndex: 105 },
	'lightbox.thumbsPosition': { sortIndex: 107 },
	'lightbox.backgroundColor': { sortIndex: 115 },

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

	'pagination.enablePagination': { sortIndex: 9990 },
	'pagination.enableInfiniteScroll': { sortIndex: 10000 },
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
	'proofing.notificationEmail': { sortIndex: 35 },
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
		sortIndex: 9990,
	},
	'responsive.mobileColumns': { sortIndex: 10 },
	'responsive.tabletColumns': { sortIndex: 20 },

	/* Slider: image size → custom dimensions + crop (sort before other slider fields using default _orig). */
	'slider.imageSize': { sortIndex: 20 },
	'slider.imageDimensions': { sortIndex: 21 },
	'slider.imageCrop': { sortIndex: 22 },

	/* Slider: autoplay cluster — pause sits directly under autoplay (then interval). */
	'slider.autoplay': { sortIndex: 50 },
	'slider.pauseOnHover': { sortIndex: 51 },
	'slider.autoplaySpeed': { sortIndex: 52 },

	/* Slider: arrows — inside toggle directly under prev/next. */
	'slider.arrows': { sortIndex: 60 },
	'slider.arrowsInside': { sortIndex: 61 },

	/* Slider: tablet/mobile slides live under Responsive nested panel (not Slider drill). */
	'slider.tabletSlides': {
		sortIndex: 30,
		row: 'slider-resp-tablet',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Tablet', 'modula-best-grid-gallery'),
		compositeStackColumns: true,
		omitFromSchemaGroupDrill: true,
	},
	'slider.tabletScrolls': {
		sortIndex: 30,
		row: 'slider-resp-tablet',
		slot: 1,
		omitFromSchemaGroupDrill: true,
	},
	'slider.mobileSlides': {
		sortIndex: 40,
		row: 'slider-resp-mobile',
		slot: 0,
		compositeHeading: true,
		compositeStackTitle: __('Mobile', 'modula-best-grid-gallery'),
		compositeStackColumns: true,
		compositeDividerBefore: true,
		omitFromSchemaGroupDrill: true,
	},
	'slider.mobileScrolls': {
		sortIndex: 40,
		row: 'slider-resp-mobile',
		slot: 1,
		omitFromSchemaGroupDrill: true,
	},
	'slider.imageInfoPosition': {
		sortIndex: 145,
		omitFromSchemaGroupDrill: true,
	},
	'slider.imageInfo': {
		sortIndex: 142,
		omitFromSchemaGroupDrill: true,
	},
};
