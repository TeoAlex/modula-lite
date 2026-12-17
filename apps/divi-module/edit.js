import { __, sprintf } from '@wordpress/i18n';
import { ModuleContainer } from '@divi/module';

import { ModuleStyles } from './styles';

/**
 * The module in the Divi 5 Visual Builder: a label for the chosen gallery until the Builder
 * preview renders the gallery itself.
 *
 * @param {Object} props          Divi module edit props.
 * @param {Object} props.attrs    Module attributes.
 * @param {Object} props.elements Divi module elements.
 * @param {string} props.id       Module ID.
 * @param {string} props.name     Module name.
 * @return {Element} Module.
 */
export function GalleryEdit({ attrs, elements, id, name }) {
	const value = attrs?.gallery?.innerContent?.desktop?.value;
	// Same rule as the PHP render: only a string or number names a gallery.
	const galleryId =
		'string' === typeof value || 'number' === typeof value
			? String(value)
			: '';
	// 'none' is the Divi 4 module's default, carried over by Divi conversion.
	const hasGallery = '' !== galleryId && 'none' !== galleryId;
	const label = hasGallery
		? sprintf(
				/* translators: %s: gallery ID. */
				__('Modula gallery #%s', 'modula-best-grid-gallery'),
				galleryId
			)
		: __('Select a gallery', 'modula-best-grid-gallery');

	return (
		<ModuleContainer
			attrs={attrs}
			elements={elements}
			id={id}
			name={name}
			stylesComponent={ModuleStyles}
		>
			{elements.styleComponents({ attrName: 'module' })}
			<div className="modula-divi-module-placeholder">{label}</div>
		</ModuleContainer>
	);
}
