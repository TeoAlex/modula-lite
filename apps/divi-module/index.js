import { addAction } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';
import { registerModule } from '@divi/module-library';
import { registerFieldComponent } from '@divi/field-library';

import metadata from './module.json';
import conversionOutline from './conversion-outline.json';
import { GalleryEdit } from './edit';
import { GALLERY_SELECT_FIELD, GallerySelect } from './gallery-select';
import { ModuleStyles } from './styles';

/**
 * module.json with its author-facing text translated; makepot does not read module.json.
 *
 * @return {Object} Module metadata.
 */
function translatedMetadata() {
	const translated = structuredClone(metadata);
	const galleryField =
		translated.attributes.gallery.settings.innerContent.item;
	galleryField.label = __('Gallery', 'modula-best-grid-gallery');
	galleryField.description = __(
		'Choose the Modula gallery to show.',
		'modula-best-grid-gallery'
	);
	translated.settings.groups.contentGallery.component.props.groupLabel = __(
		'Gallery',
		'modula-best-grid-gallery'
	);
	translated.title = __('Modula Gallery', 'modula-best-grid-gallery');
	translated.titles = __('Modula Galleries', 'modula-best-grid-gallery');
	return translated;
}

// Divi looks fields up when it draws the settings panel, so the picker only needs to be known by then.
registerFieldComponent({
	name: GALLERY_SELECT_FIELD,
	component: GallerySelect,
});

// Divi 5 registers third-party modules once its module library store exists.
addAction(
	'divi.moduleLibrary.registerModuleLibraryStore.after',
	'modula.galleryModule',
	() => {
		registerModule(translatedMetadata(), {
			conversionOutline,
			renderers: { edit: GalleryEdit, styles: ModuleStyles },
		});
	}
);
