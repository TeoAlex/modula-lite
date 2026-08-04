/**
 * Image filter tags with suggestions from gallery settings (Pro).
 * Uses FormTokenField so each filter is a visible chip, not comma-separated text.
 */

import { __ } from '@wordpress/i18n';
import { FormTokenField } from '@wordpress/components';
import { useGallerySettingsFormBundle } from '../../form/GallerySettingsFormContext';
import {
	filtersFieldToString,
	galleryFilterSuggestions,
	parseFiltersField,
} from '../bulk-edit/bulkEditUtils';
import { mergeTagsIntoGalleryFilterSettings } from '../bulk-edit/bulkEditSave';

/**
 * @param {Object}   props
 * @param {string}   props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {string[]} props.filterNames
 * @param {Object}   props.galleryForm
 */
function MetadataFiltersTokenFieldSynced({
	value,
	onChange,
	disabled,
	filterNames,
	galleryForm,
}) {
	const tokens = parseFiltersField(value);

	function handleChange(nextTokens) {
		const next = nextTokens.map((t) => String(t).trim()).filter(Boolean);
		const prev = parseFiltersField(value);
		const newTags = next.filter((tag) => !prev.includes(tag));
		if (newTags.length) {
			mergeTagsIntoGalleryFilterSettings(galleryForm, newTags);
		}
		onChange(filtersFieldToString(next));
	}

	return (
		<FormTokenField
			className="modula-image-metadata-modal__filters-token-field"
			label=""
			hideLabelFromVision
			__nextHasNoMarginBottom
			__experimentalShowHowTo={false}
			__experimentalShowPlaceholder
			suggestions={filterNames}
			value={tokens}
			onChange={handleChange}
			disabled={disabled}
			placeholder={__('Add filters…', 'modula-best-grid-gallery')}
		/>
	);
}

/**
 * @param {Object}   props
 * @param {string}   props.value
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 */
export default function MetadataFiltersAutocompleteControl(props) {
	const { form } = useGallerySettingsFormBundle();

	return (
		<form.Subscribe
			selector={(s) => {
				const list = s.values.filters?.filters;
				const filterNames = galleryFilterSuggestions(list);
				return {
					filterNames,
					_listSig: Array.isArray(list)
						? list
								.map((x, i) => `${i}\u001f${String(x)}`)
								.join('\u001e')
						: '',
				};
			}}
		>
			{(snap) => (
				<MetadataFiltersTokenFieldSynced
					{...props}
					filterNames={snap.filterNames}
					galleryForm={form}
				/>
			)}
		</form.Subscribe>
	);
}
