<?php
/**
 * Settings editor: tab categories + per-group card labels (English source strings).
 * Loaded into the v2 document as `editorNavigation`; codegen emits `modula-settings-editor-structure.js`.
 *
 * @package Modula
 */

return array(
	'categories'  =>
	array(
		array(
			'name'        => 'gallery',
			'title'       => 'Gallery & layout',
			'description' => 'Gallery type, dimensions, shuffle, grid layout, responsive columns — and all Slider-type options when the gallery is a slider (same placement as the legacy General tab).',
			'groups'      => array( 'general', 'slider', 'layout', 'responsive' ),
		),
		array(
			'name'        => 'performance',
			'title'       => 'Performance',
			'description' => 'Loading strategy and performance-related options.',
			'groups'      => array( 'performance' ),
		),
		array(
			'name'        => 'appearance',
			'title'       => 'Appearance',
			'description' => 'Captions, loading animations, and surface styling.',
			'groups'      => array( 'captions', 'style', 'loadingEffects' ),
		),
		array(
			'name'        => 'hover',
			'title'       => 'Hover',
			'description' => 'Hover effects and cursor behavior (more controls later).',
			'groups'      => array( 'hover' ),
			'auxiliaryPanel' => array(
				'kind'        => 'formField',
				'groupedPath' => 'hover.effect',
			),
		),
		array(
			'name'        => 'lightbox',
			'title'       => 'Lightbox',
			'description' => 'Flow: how images open → title/caption in the lightbox → keyboard/touch/wheel → fullscreen & toolbar buttons → slide controls → transitions → show-all / thumbnail strip → advanced styling.',
			'groups'      => array( 'lightbox' ),
		),
		array(
			'name'        => 'playback',
			'title'       => 'Slideshow',
			'description' => 'Slideshow timing when that mode is enabled (separate from per-gallery slider layout, which lives under Gallery & layout).',
			'groups'      => array( 'slideshow' ),
		),
		array(
			'name'        => 'video',
			'title'       => 'Video',
			'description' => 'Video playback, icons, and in-gallery preview. Shown when the gallery type is Video.',
			'groups'      => array( 'video' ),
			'visibleWhen' => array(
				'path' => 'general.type',
				'eq'   => 'video',
			),
		),
		array(
			'name'        => 'social',
			'title'       => 'Enable social sharing',
			'description' => 'Show a bar of sharing buttons on each image and configure networks.',
			'groups'      => array( 'social' ),
		),
		array(
			'name'        => 'interaction',
			'title'       => 'Interaction',
			'description' => 'Instagram sync, comments, deeplinks, and zoom.',
			'groups'      => array( 'deeplink', 'instagram', 'comments', 'zoom' ),
		),
		array(
			'name'        => 'filters',
			'title'       => 'Filters',
			'description' => 'Front-end gallery filters and how visitors narrow the visible images.',
			'groups'      => array( 'filters' ),
		),
		array(
			'name'        => 'pagination',
			'title'       => 'Pagination',
			'description' => 'Paging, load more, infinite scroll, and pagination styling.',
			'groups'      => array( 'pagination' ),
		),
		array(
			'name'        => 'privacy',
			'title'       => 'Photo metadata',
			'description' => 'EXIF and camera metadata in the lightbox (Modula EXIF extension).',
			'groups'      => array( 'exif' ),
		),
		array(
			'name'           => 'imageLicensing',
			'title'          => 'Image licensing',
			'description'    => 'Creative Commons / public domain license for this gallery and where it is shown.',
			'groups'         => array( 'licensing' ),
			'auxiliaryPanel' => array(
				'kind'        => 'formField',
				'groupedPath' => 'licensing.imageLicensing',
			),
		),
		array(
			'name'        => 'imageGuardian',
			'title'       => 'Image Guardian',
			'description' => 'Password protection, image protection, and watermarking.',
			'groups'      => array( 'passwordProtect', 'protection', 'watermark' ),
		),
		array(
			'name'        => 'download',
			'title'       => 'Download',
			'description' => 'Visitor download controls and download button behavior.',
			'groups'      => array( 'download' ),
		),
		array(
			'name'        => 'proofing',
			'title'       => 'Image proofing',
			'description' => 'Let clients select images, limits, and notices for approval workflows.',
			'groups'      => array( 'proofing' ),
		),
		array(
			'name'        => 'custom',
			'title'       => 'Customizations',
			'description' => 'Custom CSS and editor preferences.',
			'groups'      => array( 'customizations' ),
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
		'video'           => 'Video',
		'slideshow'       => 'Slideshow',
		'social'          => 'Enable social sharing',
		'filters'         => 'Filters',
		'pagination'      => 'Pagination',
		'deeplink'        => 'Deeplink',
		'passwordProtect' => 'Password',
		'protection'      => 'Protection',
		'download'        => 'Download',
		'zoom'            => 'Zoom',
		'watermark'       => 'Watermark',
		'exif'            => 'Photo metadata',
		'licensing'       => 'Image licensing',
		'comments'        => 'Comments',
		'proofing'        => 'Image proofing',
		'instagram'       => 'Instagram',
		'customizations'  => 'Customizations',
	),
);
