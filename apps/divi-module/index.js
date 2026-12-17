import { addAction } from '@wordpress/hooks';
import { __ } from '@wordpress/i18n';
import { registerModule } from '@divi/module-library';

import metadata from './module.json';
import conversionOutline from './conversion-outline.json';
import { GalleryEdit } from './edit';
import { ModuleStyles } from './styles';

// Divi 5 registers third-party modules once its module library store exists.
addAction(
	'divi.moduleLibrary.registerModuleLibraryStore.after',
	'modula.galleryModule',
	() => {
		registerModule(
			{
				...metadata,
				title: __('Modula Gallery', 'modula-best-grid-gallery'),
				titles: __('Modula Galleries', 'modula-best-grid-gallery'),
			},
			{
				conversionOutline,
				renderers: { edit: GalleryEdit, styles: ModuleStyles },
			}
		);
	}
);
