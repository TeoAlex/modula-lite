<?php
/**
 * Modula v2 settings adapter.
 * Converts between flat modula-settings (legacy) and grouped modula-settings-v2 schema.
 * Single source of truth for flat ↔ grouped mapping. Legacy alias: Modula_Settings_Adapter.
 *
 * @package Modula
 */

namespace Modula\V2\Settings;

defined( 'ABSPATH' ) || exit;

/**
 * Class Adapter
 */
class Adapter {

	/**
	 * Flat key => [ group, key ]. Key is the grouped schema key (camelCase).
	 *
	 * @var array<string, array{group: string, key: string}>
	 * @phpcs:disable WordPress.Arrays.ArrayDeclarationSpacing.AssociativeArrayFound, WordPress.Arrays.MultipleStatementAlignment.DoubleArrowNotAligned
	 */
	private static $flat_to_grouped = array(
		'type' => array( 'group' => 'general', 'key' => 'type' ),
		'upload_position' => array( 'group' => 'general', 'key' => 'uploadPosition' ),
		'width' => array( 'group' => 'general', 'key' => 'width' ),
		'height' => array( 'group' => 'general', 'key' => 'height' ),
		'randomFactor' => array( 'group' => 'general', 'key' => 'randomFactor' ),
		'shuffle' => array( 'group' => 'general', 'key' => 'shuffle' ),
		'grid_type' => array( 'group' => 'layout', 'key' => 'gridType' ),
		'grid_row_height' => array( 'group' => 'layout', 'key' => 'gridRowHeight' ),
		'grid_justify_last_row' => array( 'group' => 'layout', 'key' => 'gridJustifyLastRow' ),
		'grid_image_size' => array( 'group' => 'layout', 'key' => 'gridImageSize' ),
		'grid_image_dimensions' => array( 'group' => 'layout', 'key' => 'gridImageDimensions' ),
		'img_size' => array( 'group' => 'layout', 'key' => 'imgSize' ),
		'img_crop' => array( 'group' => 'layout', 'key' => 'imgCrop' ),
		'grid_image_crop' => array( 'group' => 'layout', 'key' => 'gridImageCrop' ),
		'gutter' => array( 'group' => 'layout', 'key' => 'gutter' ),
		'tablet_gutter' => array( 'group' => 'layout', 'key' => 'tabletGutter' ),
		'mobile_gutter' => array( 'group' => 'layout', 'key' => 'mobileGutter' ),
		'lightbox' => array( 'group' => 'lightbox', 'key' => 'lightbox' ),
		'show_navigation' => array( 'group' => 'lightbox', 'key' => 'showNavigation' ),
		'open_Lightbox_on' => array( 'group' => 'lightbox', 'key' => 'openOn' ),
		'doubleClick' => array( 'group' => 'lightbox', 'key' => 'doubleClick' ),
		'loop_lightbox' => array( 'group' => 'lightbox', 'key' => 'loop' ),
		'showTitleLightbox' => array( 'group' => 'lightbox', 'key' => 'showTitle' ),
		'showCaptionLightbox' => array( 'group' => 'lightbox', 'key' => 'showCaption' ),
		'captionPosition' => array( 'group' => 'lightbox', 'key' => 'captionPosition' ),
		'lightbox_keyboard' => array( 'group' => 'lightbox', 'key' => 'keyboard' ),
		'lightbox_wheel' => array( 'group' => 'lightbox', 'key' => 'wheel' ),
		'lightbox_toolbar' => array( 'group' => 'lightbox', 'key' => 'toolbar' ),
		'lightbox_close' => array( 'group' => 'lightbox', 'key' => 'close' ),
		'lightbox_thumbs' => array( 'group' => 'lightbox', 'key' => 'thumbs' ),
		'lightbox_download' => array( 'group' => 'lightbox', 'key' => 'download' ),
		'lightbox_zoom' => array( 'group' => 'lightbox', 'key' => 'zoom' ),
		'lightbox_clickSlide' => array( 'group' => 'lightbox', 'key' => 'clickSlide' ),
		'lightbox_infobar' => array( 'group' => 'lightbox', 'key' => 'infobar' ),
		'lightbox_animationEffect' => array( 'group' => 'lightbox', 'key' => 'animationEffect' ),
		'lightbox_transitionEffect' => array( 'group' => 'lightbox', 'key' => 'transitionEffect' ),
		'showAllOnLightbox' => array( 'group' => 'lightbox', 'key' => 'showAll' ),
		'lightbox_touch' => array( 'group' => 'lightbox', 'key' => 'touch' ),
		'lightbox_thumbsAutoStart' => array( 'group' => 'lightbox', 'key' => 'showThumbnails' ),
		'lightbox_background_color' => array( 'group' => 'lightbox', 'key' => 'backgroundColor' ),
		'lightbox_thumbsPosition' => array( 'group' => 'lightbox', 'key' => 'thumbsPosition' ),
		'download_all_lightbox_button' => array( 'group' => 'lightbox', 'key' => 'downloadAllButton' ),
		'enable_fullscreen' => array( 'group' => 'lightbox', 'key' => 'enableFullscreen' ),
		'open_fullscreen' => array( 'group' => 'lightbox', 'key' => 'openFullscreen' ),
		'hide_title' => array( 'group' => 'captions', 'key' => 'hideTitle' ),
		'titleColor' => array( 'group' => 'captions', 'key' => 'titleColor' ),
		'titleFontSize' => array( 'group' => 'captions', 'key' => 'titleFontSize' ),
		'mobileTitleFontSize' => array( 'group' => 'captions', 'key' => 'mobileTitleFontSize' ),
		'hide_description' => array( 'group' => 'captions', 'key' => 'hideDescription' ),
		'captionColor' => array( 'group' => 'captions', 'key' => 'captionColor' ),
		'captionFontSize' => array( 'group' => 'captions', 'key' => 'captionFontSize' ),
		'mobileCaptionFontSize' => array( 'group' => 'captions', 'key' => 'mobileCaptionFontSize' ),
		'show_gallery_title' => array( 'group' => 'captions', 'key' => 'showGalleryTitle' ),
		'gallery_title_type' => array( 'group' => 'captions', 'key' => 'galleryTitleType' ),
		'titleFontWeight' => array( 'group' => 'captions', 'key' => 'titleFontWeight' ),
		'captionFontWeight' => array( 'group' => 'captions', 'key' => 'captionFontWeight' ),
		'mobile_caption_copy' => array( 'group' => 'captions', 'key' => 'mobileCaptionCopy' ),
		'enableSocial' => array( 'group' => 'social', 'key' => 'enableSocial' ),
		'enableTwitter' => array( 'group' => 'social', 'key' => 'enableTwitter' ),
		'enableFacebook' => array( 'group' => 'social', 'key' => 'enableFacebook' ),
		'enableWhatsapp' => array( 'group' => 'social', 'key' => 'enableWhatsapp' ),
		'enableLinkedin' => array( 'group' => 'social', 'key' => 'enableLinkedin' ),
		'enablePinterest' => array( 'group' => 'social', 'key' => 'enablePinterest' ),
		'enableEmail' => array( 'group' => 'social', 'key' => 'enableEmail' ),
		'emailSubject' => array( 'group' => 'social', 'key' => 'emailSubject' ),
		'emailMessage' => array( 'group' => 'social', 'key' => 'emailMessage' ),
		'socialIconColor' => array( 'group' => 'social', 'key' => 'socialIconColor' ),
		'socialIconSize' => array( 'group' => 'social', 'key' => 'socialIconSize' ),
		'socialIconPadding' => array( 'group' => 'social', 'key' => 'socialIconPadding' ),
		'socialDesktopCollapsed' => array( 'group' => 'social', 'key' => 'socialDesktopCollapsed' ),
		'loadedScale' => array( 'group' => 'loadingEffects', 'key' => 'loadedScale' ),
		'inView' => array( 'group' => 'loadingEffects', 'key' => 'inView' ),
		'loadedRotate' => array( 'group' => 'loadingEffects', 'key' => 'loadedRotate' ),
		'loadedHSlide' => array( 'group' => 'loadingEffects', 'key' => 'loadedHSlide' ),
		'loadedVSlide' => array( 'group' => 'loadingEffects', 'key' => 'loadedVSlide' ),
		'effect' => array( 'group' => 'hover', 'key' => 'effect' ),
		'cursor' => array( 'group' => 'hover', 'key' => 'cursor' ),
		'uploadCursor' => array( 'group' => 'hover', 'key' => 'uploadCursor' ),
		'hoverColor' => array( 'group' => 'hover', 'key' => 'hoverColor' ),
		'hoverOpacity' => array( 'group' => 'hover', 'key' => 'hoverOpacity' ),
		'borderSize' => array( 'group' => 'style', 'key' => 'borderSize' ),
		'borderRadius' => array( 'group' => 'style', 'key' => 'borderRadius' ),
		'borderColor' => array( 'group' => 'style', 'key' => 'borderColor' ),
		'shadowSize' => array( 'group' => 'style', 'key' => 'shadowSize' ),
		'shadowColor' => array( 'group' => 'style', 'key' => 'shadowColor' ),
		'lazy_load' => array( 'group' => 'performance', 'key' => 'lazyLoad' ),
		'enable_optimization' => array( 'group' => 'performance', 'key' => 'enableOptimization' ),
		'thumbnail_optimization' => array( 'group' => 'performance', 'key' => 'thumbnailOptimization' ),
		'lightbox_optimization' => array( 'group' => 'performance', 'key' => 'lightboxOptimization' ),
		'modula_speed_help' => array( 'group' => 'performance', 'key' => 'modulaSpeedHelp' ),
		'enable_responsive' => array( 'group' => 'responsive', 'key' => 'enableResponsive' ),
		'tablet_columns' => array( 'group' => 'responsive', 'key' => 'tabletColumns' ),
		'mobile_columns' => array( 'group' => 'responsive', 'key' => 'mobileColumns' ),
		'slider_lightbox' => array( 'group' => 'slider', 'key' => 'lightbox' ),
		'slider_image_size' => array( 'group' => 'slider', 'key' => 'imageSize' ),
		'slider_image_dimensions' => array( 'group' => 'slider', 'key' => 'imageDimensions' ),
		'slider_image_crop' => array( 'group' => 'slider', 'key' => 'imageCrop' ),
		'slider_adaptiveHeight' => array( 'group' => 'slider', 'key' => 'adaptiveHeight' ),
		'slider_syncing' => array( 'group' => 'slider', 'key' => 'syncing' ),
		'slider_syncing_nav_size' => array( 'group' => 'slider', 'key' => 'syncingNavSize' ),
		'slider_syncing_nav_image_dimensions' => array( 'group' => 'slider', 'key' => 'syncingNavImageDimensions' ),
		'slider_syncing_nav_image_crop' => array( 'group' => 'slider', 'key' => 'syncingNavImageCrop' ),
		'slider_syncing_nav_thumbnails_number' => array( 'group' => 'slider', 'key' => 'syncingNavThumbnailsNumber' ),
		'slider_syncing_nav_thumbnails_gutter' => array( 'group' => 'slider', 'key' => 'syncingNavThumbnailsGutter' ),
		'slider_syncing_nav_thumbnails_border_color' => array( 'group' => 'slider', 'key' => 'syncingNavThumbnailsBorderColor' ),
		'slider_autoplay' => array( 'group' => 'slider', 'key' => 'autoplay' ),
		'slider_autoplaySpeed' => array( 'group' => 'slider', 'key' => 'autoplaySpeed' ),
		'slider_pauseOnHover' => array( 'group' => 'slider', 'key' => 'pauseOnHover' ),
		'slider_arrows' => array( 'group' => 'slider', 'key' => 'arrows' ),
		'slider_arrows_inside' => array( 'group' => 'slider', 'key' => 'arrowsInside' ),
		'slider_dots' => array( 'group' => 'slider', 'key' => 'dots' ),
		'slider_draggable' => array( 'group' => 'slider', 'key' => 'draggable' ),
		'slider_centerMode' => array( 'group' => 'slider', 'key' => 'centerMode' ),
		'slider_centerPadding' => array( 'group' => 'slider', 'key' => 'centerPadding' ),
		'slider_fade' => array( 'group' => 'slider', 'key' => 'fade' ),
		'slider_infinite' => array( 'group' => 'slider', 'key' => 'infinite' ),
		'slider_slidesToShow' => array( 'group' => 'slider', 'key' => 'slidesToShow' ),
		/*
		 * @deprecated For v2 React slider: Fancyapps Carousel uses slidesPerPage only; Slick’s slidesToScroll is not read by the frontend bundle. Kept for legacy flat/post saves and admin/Pro Slick.
		 */
		'slider_slidesToScroll' => array( 'group' => 'slider', 'key' => 'slidesToScroll' ),
		'slider_speed' => array( 'group' => 'slider', 'key' => 'speed' ),
		'slider_rtl' => array( 'group' => 'slider', 'key' => 'rtl' ),
		'slider_initialSlide' => array( 'group' => 'slider', 'key' => 'initialSlide' ),
		'slider_image_info' => array( 'group' => 'slider', 'key' => 'imageInfo' ),
		'slider_image_info_position' => array( 'group' => 'slider', 'key' => 'imageInfoPosition' ),
		'slider_tablet_slides' => array( 'group' => 'slider', 'key' => 'tabletSlides' ),
		/*
		 * @deprecated For v2 React slider: tabletSlides drives breakpoints; tabletScrolls (Slick) is unused in sliderSettingsToCarousel.
		 */
		'slider_tablet_scrolls' => array( 'group' => 'slider', 'key' => 'tabletScrolls' ),
		'slider_mobile_slides' => array( 'group' => 'slider', 'key' => 'mobileSlides' ),
		/*
		 * @deprecated For v2 React slider: mobileSlides drives breakpoints; mobileScrolls (Slick) is unused in sliderSettingsToCarousel.
		 */
		'slider_mobile_scrolls' => array( 'group' => 'slider', 'key' => 'mobileScrolls' ),
		'maxImagesCount' => array( 'group' => 'pagination', 'key' => 'maxImagesCount' ),
		'maxImagesCount_mobile' => array( 'group' => 'pagination', 'key' => 'maxImagesCountMobile' ),
		'enable_pagination' => array( 'group' => 'pagination', 'key' => 'enablePagination' ),
		'enable_infinite_scroll' => array( 'group' => 'pagination', 'key' => 'enableInfiniteScroll' ),
		'enable_load_more' => array( 'group' => 'pagination', 'key' => 'enableLoadMore' ),
		'pagination_number' => array( 'group' => 'pagination', 'key' => 'paginationNumber' ),
		'pagination_color' => array( 'group' => 'pagination', 'key' => 'paginationColor' ),
		'active_pagination_color' => array( 'group' => 'pagination', 'key' => 'activePaginationColor' ),
		'pagination_position' => array( 'group' => 'pagination', 'key' => 'paginationPosition' ),
		'filters' => array( 'group' => 'filters', 'key' => 'filters' ),
		'dropdownFilters' => array( 'group' => 'filters', 'key' => 'dropdownFilters' ),
		'filterClick' => array( 'group' => 'filters', 'key' => 'filterClick' ),
		'hideAllFilter' => array( 'group' => 'filters', 'key' => 'hideAllFilter' ),
		'allFilterLabel' => array( 'group' => 'filters', 'key' => 'allFilterLabel' ),
		'filterStyle' => array( 'group' => 'filters', 'key' => 'filterStyle' ),
		'filterLinkColor' => array( 'group' => 'filters', 'key' => 'filterLinkColor' ),
		'filterLinkHoverColor' => array( 'group' => 'filters', 'key' => 'filterLinkHoverColor' ),
		'defaultActiveFilter' => array( 'group' => 'filters', 'key' => 'defaultActiveFilter' ),
		'filterPositioning' => array( 'group' => 'filters', 'key' => 'filterPositioning' ),
		'filterTextAlignment' => array( 'group' => 'filters', 'key' => 'filterTextAlignment' ),
		'enableCollapsibleFilters' => array( 'group' => 'filters', 'key' => 'enableCollapsibleFilters' ),
		'collapsibleActionText' => array( 'group' => 'filters', 'key' => 'collapsibleActionText' ),
		'enableMobileDropdownFilters' => array( 'group' => 'filters', 'key' => 'enableMobileDropdownFilters' ),
		'modula_deeplink' => array( 'group' => 'deeplink', 'key' => 'modulaDeeplink' ),
		'customLinkName' => array( 'group' => 'deeplink', 'key' => 'customLinkName' ),
		'enable_password' => array( 'group' => 'passwordProtect', 'key' => 'enablePassword' ),
		'password' => array( 'group' => 'passwordProtect', 'key' => 'password' ),
		'password_protect_username' => array( 'group' => 'passwordProtect', 'key' => 'passwordProtectUsername' ),
		'password_protect_text' => array( 'group' => 'passwordProtect', 'key' => 'passwordProtectText' ),
		'enable_slideshow' => array( 'group' => 'slideshow', 'key' => 'enableSlideshow' ),
		'enable_autoplay' => array( 'group' => 'slideshow', 'key' => 'enableAutoplay' ),
		'pause_on_hover' => array( 'group' => 'slideshow', 'key' => 'pauseOnHover' ),
		'slideshow_speed' => array( 'group' => 'slideshow', 'key' => 'slideshowSpeed' ),
		'autoplay-videos' => array( 'group' => 'video', 'key' => 'autoplayVideos' ),
		'loop-videos' => array( 'group' => 'video', 'key' => 'loopVideos' ),
		'show-video-icon' => array( 'group' => 'video', 'key' => 'showVideoIcon' ),
		'use-custom-icon' => array( 'group' => 'video', 'key' => 'useCustomIcon' ),
		'custom-video-icon' => array( 'group' => 'video', 'key' => 'customVideoIcon' ),
		'video-icon-icon' => array( 'group' => 'video', 'key' => 'videoIconIcon' ),
		'video-icon-color' => array( 'group' => 'video', 'key' => 'videoIconColor' ),
		'play-icon-size' => array( 'group' => 'video', 'key' => 'playIconSize' ),
		'preview-video' => array( 'group' => 'video', 'key' => 'previewVideo' ),
		'preview-video-duration' => array( 'group' => 'video', 'key' => 'previewVideoDuration' ),
		'autoplay_thumbnail' => array( 'group' => 'video', 'key' => 'autoplayThumbnail' ),
		'playlist_position' => array( 'group' => 'video', 'key' => 'playlistPosition' ),
		'protection' => array( 'group' => 'protection', 'key' => 'protection' ),
		'url_protection' => array( 'group' => 'protection', 'key' => 'urlProtection' ),
		'blur_protection' => array( 'group' => 'protection', 'key' => 'blurProtection' ),
		'enable_download' => array( 'group' => 'download', 'key' => 'enableDownload' ),
		'download_image_sizes' => array( 'group' => 'download', 'key' => 'downloadImageSizes' ),
		'download_gallery_button' => array( 'group' => 'download', 'key' => 'downloadGalleryButton' ),
		'download_all_gallery_button' => array( 'group' => 'download', 'key' => 'downloadAllGalleryButton' ),
		'download_all_color' => array( 'group' => 'download', 'key' => 'downloadAllColor' ),
		'download_all_background_color' => array( 'group' => 'download', 'key' => 'downloadAllBackgroundColor' ),
		'download_all_gallery_button_icon' => array( 'group' => 'download', 'key' => 'downloadAllGalleryButtonIcon' ),
		'download_all_gallery_icon_color' => array( 'group' => 'download', 'key' => 'downloadAllGalleryIconColor' ),
		'download_all_hposition' => array( 'group' => 'download', 'key' => 'downloadAllHposition' ),
		'download_all_position' => array( 'group' => 'download', 'key' => 'downloadAllPosition' ),
		'download_all_label' => array( 'group' => 'download', 'key' => 'downloadAllLabel' ),
		'custom_zip_name' => array( 'group' => 'download', 'key' => 'customZipName' ),
		'enable_zoom' => array( 'group' => 'zoom', 'key' => 'enableZoom' ),
		'zoom_on_hover' => array( 'group' => 'zoom', 'key' => 'zoomOnHover' ),
		'zoom_type' => array( 'group' => 'zoom', 'key' => 'zoomType' ),
		'zoom_effect' => array( 'group' => 'zoom', 'key' => 'zoomEffect' ),
		'zoom_window_position' => array( 'group' => 'zoom', 'key' => 'zoomWindowPosition' ),
		'zoom_window_size' => array( 'group' => 'zoom', 'key' => 'zoomWindowSize' ),
		'zoom_lens_size' => array( 'group' => 'zoom', 'key' => 'zoomLensSize' ),
		'zoom_lens_shape' => array( 'group' => 'zoom', 'key' => 'zoomLensShape' ),
		'zoom_tint_color' => array( 'group' => 'zoom', 'key' => 'zoomTintColor' ),
		'zoom_tint_opacity' => array( 'group' => 'zoom', 'key' => 'zoomTintOpacity' ),
		'enable_watermark' => array( 'group' => 'watermark', 'key' => 'enableWatermark' ),
		'custom_settings_watermark' => array( 'group' => 'watermark', 'key' => 'customSettingsWatermark' ),
		'watermark_image' => array( 'group' => 'watermark', 'key' => 'watermarkImage' ),
		'watermark_position' => array( 'group' => 'watermark', 'key' => 'watermarkPosition' ),
		'watermark_margin' => array( 'group' => 'watermark', 'key' => 'watermarkMargin' ),
		'watermark_image_dimension_width' => array( 'group' => 'watermark', 'key' => 'watermarkImageDimensionWidth' ),
		'watermark_image_dimension_height' => array( 'group' => 'watermark', 'key' => 'watermarkImageDimensionHeight' ),
		'watermark_enable_backup' => array( 'group' => 'watermark', 'key' => 'watermarkEnableBackup' ),
		'watermark_apply_to_existing_images' => array( 'group' => 'watermark', 'key' => 'watermarkApplyToExistingImages' ),
		'watermark_remove_watermark' => array( 'group' => 'watermark', 'key' => 'watermarkRemoveWatermark' ),
		'enable_exif' => array( 'group' => 'exif', 'key' => 'enableExif' ),
		'exif_camera' => array( 'group' => 'exif', 'key' => 'exifCamera' ),
		'exif_lens' => array( 'group' => 'exif', 'key' => 'exifLens' ),
		'exif_shutter_speed' => array( 'group' => 'exif', 'key' => 'exifShutterSpeed' ),
		'exif_aperture' => array( 'group' => 'exif', 'key' => 'exifAperture' ),
		'exif_focal_length' => array( 'group' => 'exif', 'key' => 'exifFocalLength' ),
		'exif_iso' => array( 'group' => 'exif', 'key' => 'exifIso' ),
		'exif_date' => array( 'group' => 'exif', 'key' => 'exifDate' ),
		'image_licensing' => array( 'group' => 'licensing', 'key' => 'imageLicensing' ),
		'display_with_description' => array( 'group' => 'licensing', 'key' => 'displayWithDescription' ),
		'show_on_lightbox' => array( 'group' => 'licensing', 'key' => 'showOnLightbox' ),
		'comment_status' => array( 'group' => 'comments', 'key' => 'commentStatus' ),
		'toggle_comments' => array( 'group' => 'comments', 'key' => 'toggleComments' ),
		'start_collapsed' => array( 'group' => 'comments', 'key' => 'startCollapsed' ),
		'image_proofing' => array( 'group' => 'proofing', 'key' => 'imageProofing' ),
		'min_selection' => array( 'group' => 'proofing', 'key' => 'minSelection' ),
		'max_selection' => array( 'group' => 'proofing', 'key' => 'maxSelection' ),
		'login_rejection_notice' => array( 'group' => 'proofing', 'key' => 'loginRejectionNotice' ),
		'show_login_link' => array( 'group' => 'proofing', 'key' => 'showLoginLink' ),
		'expire_rejection_notice' => array( 'group' => 'proofing', 'key' => 'expireRejectionNotice' ),
		'expire_link_to_page' => array( 'group' => 'proofing', 'key' => 'expireLinkToPage' ),
		'expire_link_to_page_url' => array( 'group' => 'proofing', 'key' => 'expireLinkToPageUrl' ),
		'syncWithInstagram' => array( 'group' => 'instagram', 'key' => 'syncWithInstagram' ),
		'style' => array( 'group' => 'customizations', 'key' => 'style' ),
		'last_visited_tab' => array( 'group' => 'customizations', 'key' => 'lastVisitedTab' ),
	);
	// phpcs:enable WordPress.Arrays.ArrayDeclarationSpacing.AssociativeArrayFound, WordPress.Arrays.MultipleStatementAlignment.DoubleArrowNotAligned

	/** @var array<string, string>|null */
	private static $grouped_to_flat = null;

	private static function get_grouped_to_flat() {
		if ( null !== self::$grouped_to_flat ) {
			return self::$grouped_to_flat;
		}
		self::$grouped_to_flat = array();
		foreach ( self::$flat_to_grouped as $flat => $entry ) {
			self::$grouped_to_flat[ $entry['group'] . '.' . $entry['key'] ] = $flat;
		}
		return self::$grouped_to_flat;
	}

	/**
	 * Flat keys that are numeric and must preserve 0 (never converted to boolean false).
	 *
	 * @var array<string>
	 */
	private static $numeric_flat_keys = array(
		'gutter',
		'tablet_gutter',
		'mobile_gutter',
		'grid_row_height',
	);

	/**
	 * Canonical shape for v2 width/height settings: associative array with integer width and height.
	 * Accepts legacy `0`, `[ w, h ]`, or `{ width, height }` from flat/meta or REST.
	 *
	 * @param mixed $value Raw value.
	 * @return array{width: int, height: int}
	 */
	public static function normalize_width_height_object( $value ) {
		if ( is_array( $value ) && isset( $value['width'], $value['height'] ) ) {
			return array(
				'width'  => absint( $value['width'] ),
				'height' => absint( $value['height'] ),
			);
		}
		if ( is_array( $value ) && array_key_exists( 0, $value ) && array_key_exists( 1, $value ) && ! isset( $value['width'] ) ) {
			return array(
				'width'  => absint( $value[0] ),
				'height' => absint( $value[1] ),
			);
		}
		if ( is_object( $value ) ) {
			$arr = (array) $value;
			if ( isset( $arr['width'], $arr['height'] ) ) {
				return array(
					'width'  => absint( $arr['width'] ),
					'height' => absint( $arr['height'] ),
				);
			}
		}
		return array(
			'width'  => 0,
			'height' => 0,
		);
	}

	private static function normalize_for_grouped( $value, $flat_key ) {
		if ( '' === $value || null === $value ) {
			return $value;
		}
		if ( is_array( $value ) ) {
			return array_map(
				function ( $v ) use ( $flat_key ) {
					return self::normalize_for_grouped( $v, $flat_key );
				},
				$value
			);
		}
		if ( is_object( $value ) ) {
			return $value;
		}
		$str = is_string( $value ) ? $value : (string) $value;
		// Preserve 0 for numeric settings (gutter, etc.) so backend sends 0, not false.
		if ( in_array( $flat_key, self::$numeric_flat_keys, true ) && ( 0 === $value || '0' === $str ) ) {
			return 0;
		}
		if ( '0' === $str || '1' === $str || true === $value || false === $value ) {
			return (bool) ( true === $value || '1' === $value || '1' === $str );
		}
		if ( is_numeric( $str ) && false === strpos( $str, '.' ) ) {
			return (int) $str;
		}
		return $value;
	}

	/**
	 * Map legacy "grid + columns auto" to v2 "justified-grid".
	 * Old settings: Gallery type masonry with columns auto → v2 Gallery type justified grid.
	 *
	 * @param array<string, array<string, mixed>> $grouped Grouped settings (modified in place).
	 */
	private static function apply_legacy_type_mapping( array &$grouped ) {
		$type      = isset( $grouped['general']['type'] ) ? $grouped['general']['type'] : null;
		$grid_type = isset( $grouped['layout']['gridType'] ) ? $grouped['layout']['gridType'] : null;
		if ( 'grid' === $type && 'automatic' === $grid_type ) {
			$grouped['general']['type'] = 'justified-grid';
			// Column count is not used for justified layout; normalize stale "automatic".
			$grouped['layout']['gridType'] = '3';
		}
		// Legacy saves may still have automatic after type was already justified-grid.
		if ( 'justified-grid' === $type && 'automatic' === $grid_type ) {
			$grouped['layout']['gridType'] = '3';
		}
	}

	/** @param array<string, mixed> $flat */
	public static function to_grouped( array $flat ) {
		$grouped = array();
		foreach ( $flat as $flat_key => $value ) {
			if ( ! isset( self::$flat_to_grouped[ $flat_key ] ) ) {
				continue;
			}
			$entry = self::$flat_to_grouped[ $flat_key ];
			$g     = $entry['group'];
			$k     = $entry['key'];
			if ( ! isset( $grouped[ $g ] ) ) {
				$grouped[ $g ] = array();
			}
			if ( in_array( $flat_key, array( 'slider_image_dimensions', 'slider_syncing_nav_image_dimensions', 'grid_image_dimensions' ), true ) ) {
				$grouped[ $g ][ $k ] = self::normalize_width_height_object( $value );
			} else {
				$grouped[ $g ][ $k ] = self::normalize_for_grouped( $value, $flat_key );
			}
		}
		self::apply_legacy_type_mapping( $grouped );
		return $grouped;
	}

	/** @param array<string, array<string, mixed>> $grouped */
	public static function to_flat( array $grouped ) {
		$reverse = self::get_grouped_to_flat();
		$flat    = array();
		foreach ( $grouped as $group => $keys ) {
			if ( ! is_array( $keys ) ) {
				continue;
			}
			foreach ( $keys as $key => $value ) {
				$composite = $group . '.' . $key;
				if ( isset( $reverse[ $composite ] ) ) {
					$flat[ $reverse[ $composite ] ] = $value;
				}
			}
		}
		return $flat;
	}

	/** @return array<string, array{group: string, key: string}> */
	public static function get_flat_to_grouped_mapping() {
		return self::$flat_to_grouped;
	}
}
