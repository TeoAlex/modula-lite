/**
 * Vertical nav + section copy for the image metadata modal.
 */
import { __ } from '@wordpress/i18n';
import { edit, link, filter, video, capturePhoto } from '@wordpress/icons';

/** @type {{ name: string, title: string, description: string, icon: import('@wordpress/icons').Icon }[]} */
export const IMAGE_METADATA_SECTIONS = [
	{
		name: 'content',
		title: __('Content', 'modula-best-grid-gallery'),
		description: __(
			'Update the text details that describe this image.',
			'modula-best-grid-gallery'
		),
		icon: edit,
	},
	{
		name: 'link',
		title: __('Link & display', 'modula-best-grid-gallery'),
		description: __(
			'Set where the image links and how it is positioned in the tile.',
			'modula-best-grid-gallery'
		),
		icon: link,
	},
	{
		name: 'filters',
		title: __('Filters', 'modula-best-grid-gallery'),
		description: __(
			'Assign filter tags visitors can use to narrow the gallery.',
			'modula-best-grid-gallery'
		),
		icon: filter,
	},
	{
		name: 'video',
		title: __('Video', 'modula-best-grid-gallery'),
		description: __(
			'Replace or enhance this tile with hosted video settings.',
			'modula-best-grid-gallery'
		),
		icon: video,
	},
	{
		name: 'exif',
		title: __('EXIF', 'modula-best-grid-gallery'),
		description: __(
			'Camera metadata shown when EXIF display is enabled.',
			'modula-best-grid-gallery'
		),
		icon: capturePhoto,
	},
];
