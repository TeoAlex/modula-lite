/**
 * An image's filters as chips, then "+ Add" (canvas, image edit panel and
 * Bulk edit). "+ Add" opens a search over the gallery's filters that can
 * also name a new one. The caller saves the value; new names reach the
 * gallery's filter list through that save.
 */
import './_filter-chips-editor.scss';
import { useCallback, useState } from '@wordpress/element';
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
} from './filterTokenSuggestions';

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
 * The caller owns `isAdding`, so a field label can point at the search
 * while it shows.
 *
 * @param {Object}                   props
 * @param {string}                   props.value          Comma-separated filter names.
 * @param {(v: string) => void}      props.onChange       Receives comma-separated names.
 * @param {string}                   props.searchId       Id of the search input.
 * @param {boolean}                  props.isAdding       The search shows instead of "+ Add".
 * @param {(adding: boolean) => void} props.onAddingChange
 */
export default function FilterChipsEditor({
	value,
	onChange,
	searchId,
	isAdding,
	onAddingChange,
}) {
	const { form: galleryForm } = useGallerySettingsFormBundle();
	const [query, setQuery] = useState('');
	const tokens = parseFiltersField(value);

	// Focus the search once "+ Add" reveals it.
	const focusSearch = useCallback((node) => {
		node?.querySelector('input')?.focus();
	}, []);

	return (
		<>
			<div className="modula-filter-chips">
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
						className="modula-filter-chips__add"
						onClick={() => onAddingChange(true)}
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
						// Focus leaving the search puts "+ Add" back.
						<div
							ref={focusSearch}
							onBlur={(event) => {
								if (
									!event.currentTarget.contains(
										event.relatedTarget
									)
								) {
									onAddingChange(false);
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
		</>
	);
}
