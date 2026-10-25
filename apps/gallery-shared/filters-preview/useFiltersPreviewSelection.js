/**
 * The Filters tab preview's current chip: the clicked one, else the one the
 * preview opens on (`initialFiltersPreviewKey`). A change of that opening
 * chip (Selected by default, Hide All, the list) drops the click.
 *
 * @package
 */

import { useMemo, useState } from '@wordpress/element';
import { isFilterBarDefaultAll } from '../utils/filterBarModel';
import { initialFiltersPreviewKey } from './filtersPreviewSelection';

/**
 * @param {Object} groupedSettings Grouped settings (`filters.*`).
 * @return {{
 *   currentKey: string,
 *   allIsCurrent: boolean,
 *   selectKey: (key: string) => void,
 * }} The current chip key, whether All is the current chip, and the click.
 */
export function useFiltersPreviewSelection(groupedSettings) {
	const defaultActiveKey = useMemo(
		() => initialFiltersPreviewKey(groupedSettings),
		[groupedSettings]
	);

	const [clickedKey, setClickedKey] = useState(
		/** @type {string|null} */ (null)
	);
	const [clickedUnderKey, setClickedUnderKey] = useState(defaultActiveKey);
	// Adjusted while rendering (React's "reset state on a prop change"), so
	// no frame shows a click made under the previous opening chip.
	if (clickedUnderKey !== defaultActiveKey) {
		setClickedUnderKey(defaultActiveKey);
		setClickedKey(null);
	}

	const currentKey = clickedKey ?? defaultActiveKey;
	const allIsCurrent =
		currentKey === 'all' &&
		(clickedKey === 'all' ||
			isFilterBarDefaultAll(
				groupedSettings?.filters?.defaultActiveFilter
			));

	return { currentKey, allIsCurrent, selectKey: setClickedKey };
}
