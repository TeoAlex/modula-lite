/**
 * The rebuilt Image edit panel still edits every item key it edited before
 * the redesign (ticket 12), and Remove acts without a confirm step.
 *
 * @package
 */

import fs from 'fs';
import path from 'path';

/** @param {string} file */
const read = (file) => fs.readFileSync(path.join(__dirname, file), 'utf8');

const imagePanelSrc = [
	'GalleryItemEditPanel.jsx',
	'ImageEditTextCard.jsx',
	'ImageEditLinkCard.jsx',
	'ImageEditHoverCard.jsx',
	'ImageEditMoreSettings.jsx',
]
	.map(read)
	.join('\n');

/** Keys the autosave patches (`useGalleryItemMetadataAutosave`), minus the focus point. */
const EDITED_KEYS = [
	'alt',
	'title',
	'description',
	'link',
	'target',
	'togglelightbox',
	'hide_title',
	'filters',
	'video_url',
	'video_thumbnail',
	'autoplay_thumbnail',
	'autoplay_lightbox',
	'loop_video',
	'exif_camera',
	'exif_lens',
	'exif_focal_length',
	'exif_shutter_speed',
	'exif_aperture',
	'exif_iso',
	'exif_date',
];

/**
 * A form field is bound by `name="key"` in JSX or `name: 'key'` in a field table.
 *
 * @param {string} key
 * @return {RegExp} Matches the binding.
 */
const bindingOf = (key) => new RegExp(`name(="|: ')${key}['"]`);

/** Item keys named in `utils/galleryItemFields.js`, bound by their constant. */
const EDITED_KEY_CONSTANTS = ['ITEM_HOVER_PRESET_KEY', 'ITEM_CSS_CLASS_KEY'];

describe('Image edit panel fields', () => {
	it.each(EDITED_KEYS)('binds a field to %s', (key) => {
		expect(imagePanelSrc).toMatch(bindingOf(key));
	});

	it.each(EDITED_KEY_CONSTANTS)('binds a field to %s', (constant) => {
		expect(imagePanelSrc).toContain(`name={${constant}}`);
	});

	it('removes without a confirm step', () => {
		const removers = [
			read('ImageEditFileCard.jsx'),
			read('GalleryItemContentBlockPanel.jsx'),
		].join('\n');
		expect(removers).not.toMatch(/\bconfirm=/);
		expect(removers).not.toMatch(/from 'shared-ui'/);
	});
});
