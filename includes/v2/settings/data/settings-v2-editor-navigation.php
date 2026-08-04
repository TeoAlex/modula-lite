<?php

/**
 * Settings editor: tab categories + per-group card labels (English source strings).
 * Loaded into the v2 document as `editorNavigation`; codegen emits `modula-settings-editor-structure.js`.
 *
 * Hub `icon` values map to `TAKEOVER_HUB_ICON_BY_ID` in `apps/settings-editor/constants/takeoverHubSectionIcons.js`.
 *
 * @package Modula
 */

return array(
	'categories'  =>
	array(
		array(
			'name'        => 'layout',
			'title'       => 'Layout',
			'description' => 'Gallery type, dimensions, spacing, image appearance and responsive behavior',
			'hubSections' =>
			array(
				array(
					'type'  => 'submenu',
					'label' => '',
					'items' =>
					array(
						array(
							'type'              => 'field',
							'groupedPath'       => 'general.type',
							'fieldPresentation' => 'embedded',
						),
						array(
							'type'         => 'drill',
							'label'        => 'Gallery layout',
							'icon'         => 'layout',
							'visibleWhen'  => array(
								'all' =>
								array(
									array(
										'path' => 'general.type',
										'neq'  => 'slider',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'story',
									),
								),
							),
							'groupedPaths' =>
							array(
								0  => 'general.width',
								1  => 'general.height',
								2  => 'layout.gridType',
								3  => 'polaroid.uniformSize',
								4  => 'polaroid.uniformColumns',
								5  => 'layout.uniformGridTileAspect',
								6  => 'layout.uniformGridTileAspectCustom',
								7  => 'layout.fitGridImageAlign',
								8  => 'layout.gridRowHeight',
								9  => 'layout.gridJustifyLastRow',
								10 => 'layout.gutter',
								11 => 'layout.tabletGutter',
								12 => 'layout.mobileGutter',
								13 => 'layout.gridImageSize',
								14 => 'layout.gridImageDimensions',
								15 => 'layout.gridImageCrop',
								16 => 'layout.parallaxOverlayEnabled',
								17 => 'layout.parallaxOverlayBackground',
								18 => 'layout.parallaxCaption',
								19 => 'layout.parallaxMotionPreset',
								20 => 'general.randomFactor',
								21 => 'polaroid.randomFactor',
								22 => 'polaroid.rotationMax',
								23 => 'polaroid.scatterMax',
								24 => 'polaroid.showPin',
								25 => 'polaroid.framePadding',
								26 => 'polaroid.chinHeight',
								27 => 'general.shuffle',
							),
						),
						array(
							'type'                => 'drill',
							'label'               => 'Slider',
							'icon'                => 'gallery',
							'prependGroupedPaths' =>
							array(
								0 => 'general.width',
							),
							'group'               => 'slider',
							'visibleWhen'         => array(
								'path' => 'general.type',
								'eq'   => 'slider',
							),
						),
						array(
							'type'                => 'drill',
							'label'               => 'Story',
							'icon'                => 'gallery',
							'prependGroupedPaths' =>
							array(
								0 => 'general.width',
							),
							'group'               => 'story',
							'visibleWhen'         => array(
								'path' => 'general.type',
								'eq'   => 'story',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'pagination.enablePagination',
							'icon'        => 'queryPagination',
							'visibleWhen' => array(
								'all' =>
								array(
									array(
										'path' => 'general.type',
										'neq'  => 'slider',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'story',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'parallax-masonry',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'video',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'bnb',
									),
								),
							),
						),
						array(
							'type'                => 'drill',
							'group'               => 'captions',
							'icon'                => 'caption',
							'prependGroupedPaths' =>
							array(
								0 => 'slider.imageInfo',
								1 => 'slider.imageInfoPosition',
							),
							'visibleWhen'         => array(
								'path' => 'general.type',
								'eq'   => 'slider',
							),
						),
						array(
							'type'        => 'drill',
							'group'       => 'captions',
							'icon'        => 'caption',
							'visibleWhen' => array(
								'all' => array(
									array(
										'path' => 'general.type',
										'neq'  => 'slider',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'video',
									),
								),
							),
						),
						array(
							'type'           => 'drill',
							'group'          => 'hover',
							'auxiliaryPanel' => array(
								'kind' => 'hoverEffectBuilder',
							),
							'icon'           => 'brush',
							'visibleWhen'    => array(
								'all' => array(
									array(
										'path' => 'general.type',
										'neq'  => 'video',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'story',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'slider',
									),
								),
							),
						),
						array(
							'type'        => 'drill',
							'group'       => 'loadingEffects',
							'icon'        => 'shuffle',
							'visibleWhen' => array(
								'all' => array(
									array(
										'path' => 'general.type',
										'neq'  => 'parallax-masonry',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'story',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'slider',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'video',
									),
								),
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'responsive.enableResponsive',
							'icon'        => 'desktop',
							'visibleWhen' => array(
								'all' =>
								array(
									array(
										'path' => 'general.type',
										'neq'  => 'video',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'creative-gallery',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'bnb',
									),
									array(
										'path' => 'general.type',
										'neq'  => 'story',
									),
									array(
										'any' =>
										array(
											array(
												'path' => 'general.type',
												'neq'  => 'polaroid',
											),
											array(
												'path'   => 'polaroid.uniformSize',
												'truthy' => true,
											),
										),
									),
								),
							),
						),
						array(
							'type'  => 'drill',
							'group' => 'style',
							'icon'  => 'styles',
						),
					),
				),
			),
		),
		array(
			'name'        => 'lightbox',
			'title'       => 'Lightbox',
			'description' => 'Background overlay, open behavior, navigation, toolbar buttons, captions and slideshow',
			'visibleWhen' => array(
				'all' => array(
					array(
						'path' => 'general.type',
						'neq'  => 'slider',
					),
					array(
						'path' => 'general.type',
						'neq'  => 'story',
					),
					array(
						'path' => 'general.type',
						'neq'  => 'video',
					),
				),
			),
			'hubSections' =>
			array(
				array(
					'type'  => 'submenu',
					'label' => 'Lightbox',
					'items' =>
					array(
						array(
							'type'              => 'field',
							'groupedPath'       => 'lightbox.lightbox',
							'fieldPresentation' => 'embedded',
						),
						array(
							'type'         => 'drill',
							'label'        => 'Behavior',
							'icon'         => 'fullscreen',
							'visibleWhen'  => array(
								'path' => 'lightbox.lightbox',
								'eq'   => 'fancybox',
							),
							'groupedPaths' =>
							array(
								0 => 'lightbox.openOn',
								1 => 'lightbox.doubleClick',
								2 => 'lightbox.loop',
								3 => 'lightbox.clickSlide',
								4 => 'lightbox.animationEffect',
								5 => 'lightbox.transitionEffect',
								6 => 'lightbox.showAll',
								7 => 'lightbox.backgroundColor',
								8 => 'lightbox.openFullscreen',
							),
						),
						array(
							'type'         => 'drill',
							'label'        => 'Navigation',
							'icon'         => 'navigation',
							'visibleWhen'  => array(
								'path' => 'lightbox.lightbox',
								'eq'   => 'fancybox',
							),
							'groupedPaths' =>
							array(
								0 => 'lightbox.showNavigation',
								1 => 'lightbox.showThumbnails',
								2 => 'lightbox.thumbsPosition',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'lightbox.toolbar',
							'icon'        => 'menu',
							'visibleWhen' => array(
								'path' => 'lightbox.lightbox',
								'eq'   => 'fancybox',
							),
						),
						array(
							'type'         => 'drill',
							'label'        => 'Captions',
							'icon'         => 'caption',
							'visibleWhen'  => array(
								'path' => 'lightbox.lightbox',
								'eq'   => 'fancybox',
							),
							'groupedPaths' =>
							array(
								0 => 'lightbox.showTitle',
								1 => 'lightbox.showCaption',
								2 => 'lightbox.captionPosition',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'slideshow.enableSlideshow',
							'icon'        => 'next',
							'visibleWhen' => array(
								'path' => 'lightbox.lightbox',
								'eq'   => 'fancybox',
							),
						),
					),
				),
			),
		),
		array(
			'name'        => 'filters',
			'title'       => 'Filters',
			'visibleWhen' => array(
				'all' => array(
					array(
						'path' => 'general.type',
						'neq'  => 'slider',
					),
					array(
						'path' => 'general.type',
						'neq'  => 'story',
					),
					array(
						'path' => 'general.type',
						'neq'  => 'parallax-masonry',
					),
					array(
						'path' => 'general.type',
						'neq'  => 'bnb',
					),
					array(
						'path' => 'general.type',
						'neq'  => 'video',
					),
				),
			),
			'hubSections' =>
			array(
				array(
					'type'  => 'submenu',
					'label' => '',
					'items' =>
					array(
						array(
							'type'              => 'field',
							'groupedPath'       => 'filters.filters',
							'fieldPresentation' => 'embedded',
						),
						array(
							'type'         => 'drill',
							'label'        => 'Appearance',
							'icon'         => 'styles',
							'groupedPaths' =>
							array(
								0 => 'filters.filterLinkColor',
								1 => 'filters.filterLinkHoverColor',
								2 => 'filters.filterTextAlignment',
								3 => 'filters.filterPositioning',
								4 => 'filters.hideAllFilter',
								5 => 'filters.allFilterLabel',
							),
						),
						array(
							'type'         => 'drill',
							'label'        => 'Behavior',
							'icon'         => 'cog',
							'groupedPaths' =>
							array(
								0 => 'filters.dropdownFilters',
								1 => 'filters.defaultActiveFilter',
							),
						),
						array(
							'type'         => 'drill',
							'label'        => 'Mobile',
							'icon'         => 'mobile',
							'groupedPaths' =>
							array(
								0 => 'filters.enableCollapsibleFilters',
								1 => 'filters.collapsibleActionText',
								2 => 'filters.enableMobileDropdownFilters',
							),
						),
					),
				),
			),
		),
		array(
			'name'        => 'interaction',
			'title'       => 'Interaction',
			'description' => 'Actions visitors can take: download images, share on social media and leave comments',
			'visibleWhen' => array(
				'path' => 'general.type',
				'neq'  => 'video',
			),
			'hubSections' =>
			array(
				array(
					'type'  => 'submenu',
					'label' => 'Interaction',
					'items' =>
					array(
						array(
							'type'        => 'field',
							'groupedPath' => 'download.enableDownload',
							'icon'        => 'download',
							'visibleWhen' => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'social.enableSocial',
							'icon'        => 'share',
							'visibleWhen' => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'comments.commentStatus',
							'icon'        => 'comment',
							'visibleWhen' => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
					),
				),
			),
		),
		array(
			'name'        => 'protection',
			'title'       => 'Protection',
			'description' => 'Security options: watermark, password protection, image licensing and image guardian',
			'hubSections' =>
			array(
				array(
					'type'  => 'submenu',
					'label' => 'Protection',
					'items' =>
					array(
						array(
							'type'        => 'field',
							'groupedPath' => 'watermark.enableWatermark',
							'icon'        => 'image',
							'visibleWhen' => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'passwordProtect.enablePassword',
							'icon'        => 'lock',
						),
						array(
							'type'           => 'drill',
							'label'          => 'Licensing',
							'icon'           => 'info',
							'groupedPaths'   =>
							array(
								0 => 'licensing.displayWithDescription',
								1 => 'licensing.showOnLightbox',
							),
							'auxiliaryPanel' =>
							array(
								'kind'        => 'formField',
								'groupedPath' => 'licensing.imageLicensing',
							),
							'visibleWhen'    => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
						array(
							'type'                    => 'drill',
							'label'                   => 'Image Guardian',
							'icon'                    => 'shield',
							'nestedUpsellGroupedPath' => 'protection.protection',
							'groupedPaths'            =>
							array(
								0 => 'protection.protection',
								1 => 'protection.blurProtection',
								2 => 'protection.urlProtection',
							),
							'visibleWhen'             => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
					),
				),
			),
		),
		array(
			'name'        => 'advanced',
			'title'       => 'Advanced',
			'description' => 'Niche and technical settings: EXIF, zoom, deep links, Instagram sync, performance and image proofing',
			'visibleWhen' => array(
				'path' => 'general.type',
				'neq'  => 'video',
			),
			'hubSections' =>
			array(
				array(
					'type'  => 'submenu',
					'label' => 'Advanced',
					'items' =>
					array(
						array(
							'type'        => 'field',
							'groupedPath' => 'exif.enableExif',
							'icon'        => 'capturePhoto',
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'zoom.enableZoom',
							'icon'        => 'search',
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'deeplink.modulaDeeplink',
							'icon'        => 'link',
						),
						array(
							'type'  => 'drill',
							'group' => 'instagram',
							'icon'  => 'atSymbol',
						),
						array(
							'type'  => 'drill',
							'group' => 'performance',
							'icon'  => 'chartBar',
						),
						array(
							'type'                    => 'drill',
							'group'                   => 'proofing',
							'icon'                    => 'people',
							'nestedUpsellGroupedPath' => 'proofing.imageProofing',
							'groupedPaths'            =>
							array(
								0 => 'proofing.imageProofing',
								1 => 'proofing.minSelection',
								2 => 'proofing.maxSelection',
								3 => 'proofing.notificationEmail',
								4 => 'proofing.showLoginLink',
								5 => 'proofing.loginRejectionNotice',
								6 => 'proofing.expireLinkToPage',
								7 => 'proofing.expireLinkToPageUrl',
								8 => 'proofing.expireRejectionNotice',
							),
						),
					),
				),
			),
		),
		array(
			'name'        => 'video',
			'title'       => 'Video',
			'description' => 'Video playback, play icons, lightbox autoplay, and hover preview for Video galleries and mixed image galleries that include videos.',
			'visibleWhen' => array(
				'all' => array(
					array(
						'path' => 'general.type',
						'neq'  => 'story',
					),
					array(
						'path' => 'general.type',
						'neq'  => 'slider',
					),
				),
			),
			'hubSections' =>
			array(
				array(
					'type'  => 'submenu',
					'label' => '',
					'items' =>
					array(
						array(
							'type'              => 'field',
							'groupedPath'       => 'video.playlistPosition',
							'fieldPresentation' => 'embedded',
							'visibleWhen'       => array(
								'path' => 'general.type',
								'eq'   => 'video',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'video.autoplayVideos',
							'icon'        => 'next',
							'visibleWhen' => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
						array(
							'type'        => 'field',
							'groupedPath' => 'video.loopVideos',
							'icon'        => 'shuffle',
							'visibleWhen' => array(
								'path' => 'general.type',
								'neq'  => 'video',
							),
						),
						array(
							'type'         => 'drill',
							'label'        => 'Play icon',
							'icon'         => 'image',
							'groupedPaths' =>
							array(
								0 => 'video.showVideoIcon',
								1 => 'video.useCustomIcon',
								2 => 'video.customVideoIcon',
								3 => 'video.videoIconIcon',
								4 => 'video.videoIconColor',
								5 => 'video.playIconSize',
							),
						),
						array(
							'type'         => 'drill',
							'label'        => 'Hover preview',
							'icon'         => 'search',
							'groupedPaths' =>
							array(
								0 => 'video.previewVideo',
								1 => 'video.previewVideoDuration',
								2 => 'video.autoplayThumbnail',
							),
						),
					),
				),
			),
		),
	),
	'groupLabels' =>
	array(
		'general'         => 'General',
		'layout'          => 'Layout',
		'responsive'      => 'Responsive',
		'performance'     => 'Performance',
		'captions'        => 'Captions & titles',
		'hover'           => 'Hover',
		'style'           => 'Style',
		'loadingEffects'  => 'Loading effects',
		'lightbox'        => 'Lightbox',
		'slider'          => 'Slider',
		'story'           => 'Story',
		'video'           => 'Video',
		'slideshow'       => 'Slideshow',
		'social'          => 'Social',
		'filters'         => 'Filters',
		'pagination'      => 'Pagination',
		'deeplink'        => 'Deeplink',
		'passwordProtect' => 'Password protect',
		'protection'      => 'Image Guardian',
		'download'        => 'Download',
		'zoom'            => 'Zoom',
		'watermark'       => 'Watermark',
		'exif'            => 'EXIF',
		'licensing'       => 'Image licensing',
		'comments'        => 'Comments',
		'proofing'        => 'Image proofing',
		'instagram'       => 'Instagram',
	),
);
