/**
 * Image edit panel — the image's filters as chips, then "+ Add" (canvas).
 * "+ Add" opens a search over the gallery's filters that can also name a new
 * one; the item autosave adds new names to the gallery's filter list
 * (`useGalleryItemMetadataAutosave`).
 */
import { useCallback, useId, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Chip, TokenPicker } from 'admin-ui';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import {
	filtersFieldToString,
	galleryFilterSuggestions,
	parseFiltersField,
} from '../bulk-edit/bulkEditUtils';
import {
	filterNameFromSuggestion,
	filterTokenSuggestions,
} from '../field/filterTokenSuggestions';
import ItemEditField from './ItemEditField';

/**
 * @param {string} name
 * @return {string} Label of the result that adds a new filter.
 */
function addFilterLabel(name) {
	return sprintf(
		/* translators: %s: filter name the user typed. */
		__('Add “%s”', 'modula-best-grid-gallery'),
		name
	);
}

/**
 * @param {string} name
 * @return {string} Name of a chip's remove button.
 */
function removeFilterLabel(name) {
	return sprintf(
		/* translators: %s: filter name. */
		__('Remove filter %s', 'modula-best-grid-gallery'),
		name
	);
}

/**
 * Before typing, the search lists the gallery's filters the image lacks.
 *
 * @param {string}   query
 * @param {string[]} names  The gallery's filter names.
 * @param {string[]} tokens The image's filters.
 * @return {Array<{ value: string, label: string }>} Search results.
 */
function filterSearchResults(query, names, tokens) {
	if (String(query).trim() !== '') {
		return filterTokenSuggestions({
			query,
			names,
			tokens,
			addLabel: addFilterLabel,
		});
	}
	const chosen = new Set(tokens.map((token) => token.toLowerCase()));
	return names
		.filter((name) => !chosen.has(name.toLowerCase()))
		.map((name) => ({ value: name, label: name }));
}

/**
 * @param {Object}               props
 * @param {string}               props.value    Comma-separated filter names.
 * @param {(v: string) => void}  props.onChange
 */
export default function ImageEditFiltersField({ value, onChange }) {
	const { form: galleryForm } = useGallerySettingsFormBundle();
	const searchId = `modula-item-filters-${useId()}`;
	const [isAdding, setIsAdding] = useState(false);
	const [query, setQuery] = useState('');
	const tokens = parseFiltersField(value);

	// Focus the search once "+ Add" reveals it.
	const focusSearch = useCallback((node) => {
		node?.querySelector('input')?.focus();
	}, []);

	return (
		<ItemEditField
			label={__('Filters', 'modula-best-grid-gallery')}
			controlId={isAdding ? searchId : undefined}
		>
			<div className="modula-gallery-item-edit-panel__filter-chips">
				{tokens.map((token) => (
					<Chip
						key={token}
						removeLabel={removeFilterLabel(token)}
						onRemove={() =>
							onChange(
								filtersFieldToString(
									tokens.filter((t) => t !== token)
								)
							)
						}
					>
						{token}
					</Chip>
				))}
				{isAdding ? null : (
					<button
						type="button"
						className="modula-gallery-item-edit-panel__filter-add"
						onClick={() => setIsAdding(true)}
					>
						{__('+ Add', 'modula-best-grid-gallery')}
					</button>
				)}
			</div>
			{isAdding ? (
				<galleryForm.Subscribe
					selector={(s) => s.values.filters?.filters}
				>
					{(galleryFilters) => (
						// Focus leaving the search puts "+ Add" back. Escape is
						// not handled here: the panel's window listener
						// (`GalleryItemEditSidebarContext`) closes the panel first.
						<div
							ref={focusSearch}
							onBlur={(event) => {
								if (
									!event.currentTarget.contains(
										event.relatedTarget
									)
								) {
									setIsAdding(false);
									setQuery('');
								}
							}}
						>
							<TokenPicker
								id={searchId}
								tokens={[]}
								query={query}
								onQueryChange={setQuery}
								suggestions={filterSearchResults(
									query,
									galleryFilterSuggestions(galleryFilters),
									tokens
								)}
								onPick={(option) =>
									onChange(
										filtersFieldToString([
											...tokens,
											filterNameFromSuggestion(
												option.value
											),
										])
									)
								}
								removeLabel={removeFilterLabel}
								placeholder={__(
									'Filter name',
									'modula-best-grid-gallery'
								)}
							/>
						</div>
					)}
				</galleryForm.Subscribe>
			) : null}
		</ItemEditField>
	);
}
