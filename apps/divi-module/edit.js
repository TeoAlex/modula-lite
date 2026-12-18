import { __ } from '@wordpress/i18n';
import { ModuleContainer } from '@divi/module';

import { galleryIdFromValue } from './gallery-id';
import { GalleryPreview } from './gallery-preview';
import { Placeholder } from './placeholder';
import { ModuleStyles } from './styles';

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
	const galleryId = galleryIdFromValue(
		attrs?.gallery?.innerContent?.desktop?.value
	);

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
