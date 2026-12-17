import { __ } from '@wordpress/i18n';
import { ModuleContainer } from '@divi/module';

import { GalleryPreview } from './gallery-preview';
import { Placeholder } from './placeholder';
import { ModuleStyles } from './styles';

/**
 * The chosen gallery's ID, or '' when none is chosen. 'none' is the Divi 4 module's default,
 * carried over by Divi conversion; anything but a positive whole number names no gallery.
 *
 * @param {Object} attrs Module attributes.
 * @return {string} Gallery ID.
 */
function chosenGalleryId(attrs) {
	const value = attrs?.gallery?.innerContent?.desktop?.value;
	const galleryId =
		'string' === typeof value || 'number' === typeof value
			? String(value).trim()
			: '';
	return /^[1-9]\d*$/.test(galleryId) ? galleryId : '';
}

/**
 * The module in the Divi 5 Visual Builder: the Builder preview of the chosen gallery, or a
 * placeholder until one is chosen.
 *
 * @param {Object} props          Divi module edit props.
 * @param {Object} props.attrs    Module attributes.
 * @param {Object} props.elements Divi module elements.
 * @param {string} props.id       Module ID.
 * @param {string} props.name     Module name.
 * @return {Element} Module.
 */
export function GalleryEdit({ attrs, elements, id, name }) {
	const galleryId = chosenGalleryId(attrs);

	return (
		<ModuleContainer
			attrs={attrs}
			elements={elements}
			id={id}
			name={name}
			stylesComponent={ModuleStyles}
		>
			{elements.styleComponents({ attrName: 'module' })}
			{'' === galleryId ? (
				<Placeholder>
					{__('Select a gallery', 'modula-best-grid-gallery')}
				</Placeholder>
			) : (
				<GalleryPreview key={galleryId} galleryId={galleryId} />
			)}
		</ModuleContainer>
	);
}
