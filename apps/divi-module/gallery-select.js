import { useEffect, useMemo, useState } from 'react';
import { __ } from '@wordpress/i18n';
import { fetch as diviFetch } from '@divi/rest';
import { SelectContainer } from '@divi/field-library';

import { builderRouteData } from './builder-route';
import { galleryIdFromValue } from './gallery-id';

export const GALLERY_SELECT_FIELD = 'modula/select-gallery';

const ROUTE = '/modula/v2/builder-galleries';
// Wait for a pause in typing before asking the server.
const SEARCH_DELAY = 300;

/**
 * The galleries the picker offers for a search, from the gallery list route. The chosen gallery is
 * always among them, so the closed picker can show its label.
 *
 * @param {string} search   Search text.
 * @param {string} chosenId Chosen gallery ID, or ''.
 * @return {{status: string, galleries: Array<{id: number, label: string}>}} List state.
 */
function useGalleryList(search, chosenId) {
	const [list, setList] = useState({ status: 'loading', galleries: [] });

	useEffect(() => {
		const controller = new AbortController();
		const timer = setTimeout(
			() => {
				diviFetch({
					restRoute: ROUTE,
					method: 'GET',
					// The route takes `include` as an integer, so an empty one would be refused.
					data: builderRouteData(
						'' === chosenId
							? { search }
							: { search, include: chosenId }
					),
					signal: controller.signal,
				})
					.then((body) => {
						setList(
							Array.isArray(body)
								? { status: 'ready', galleries: body }
								: { status: 'failed', galleries: [] }
						);
					})
					.catch(() => {
						if (!controller.signal.aborted) {
							setList({ status: 'failed', galleries: [] });
						}
					});
			},
			'' === search ? 0 : SEARCH_DELAY
		);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [search, chosenId]);

	return list;
}

/**
 * What the picker says when no gallery is chosen.
 *
 * @param {{status: string, galleries: Array}} list   List state.
 * @param {string}                              search Search text.
 * @return {string} Label.
 */
function emptyLabel(list, search) {
	if ('loading' === list.status) {
		return __('Loading galleries…', 'modula-best-grid-gallery');
	}
	if ('failed' === list.status) {
		return __('Could not load galleries.', 'modula-best-grid-gallery');
	}
	if (0 === list.galleries.length && '' === search) {
		return __('No galleries found.', 'modula-best-grid-gallery');
	}
	return __('Select a gallery', 'modula-best-grid-gallery');
}

/**
 * The Divi field that picks a gallery: Divi's searchable select over the gallery list route, which
 * searches on the server so every gallery can be reached while each request stays bounded.
 *
 * @param {Object} props              Divi field props.
 * @param {string} props.defaultValue Default value.
 * @param {*}      props.value        Stored gallery choice.
 * @return {Element} Field.
 */
export function GallerySelect({ defaultValue, value, ...props }) {
	const [search, setSearch] = useState('');
	const list = useGalleryList(search, galleryIdFromValue(value));
	const options = useMemo(
		() =>
			Object.fromEntries(
				list.galleries.map(({ id, label }) => [String(id), { label }])
			),
		[list.galleries]
	);
	const placeholder = emptyLabel(list, search);

	return (
		<SelectContainer
			{...props}
			value={value}
			defaultValue={defaultValue ?? ''}
			options={options}
			additionalOptions={{ '': { label: placeholder } }}
			emptyLabel={placeholder}
			searchable
			searchPlaceholder={__(
				'Search galleries by title or ID',
				'modula-best-grid-gallery'
			)}
			updateSearchQuery={setSearch}
		/>
	);
}
GallerySelect.fieldName = GALLERY_SELECT_FIELD;
