import { useMemo } from '@wordpress/element';
import { Icon, chevronUpDown, funnel } from '@wordpress/icons';
import { __ } from '@wordpress/i18n';
import { DataViews } from '@wordpress/dataviews/wp';
import { MenuSelect } from 'shared-ui/menu-select/MenuSelect';
import { ListingSearch } from './ListingSearch';
import {
	LISTING_SORT_NEWEST,
	LISTING_SORT_OLDEST,
	LISTING_STATUS_ALL,
	applyListingSort,
	applyListingStatusFilter,
	getListingSortValue,
	getListingStatusValue,
} from './listingToolbarView';

const TOOLBAR_ICON_SIZE = 16;

/**
 * @param {Array<{ label: string, value: string }>} options
 * @param {import('@wordpress/icons').IconType} iconType
 * @return {import('shared-ui/menu-select/MenuSelect').MenuSelectOption[]}
 */
function optionsWithIcon(options, iconType) {
	const icon = <Icon icon={iconType} size={TOOLBAR_ICON_SIZE} />;
	return options.map((option) => ({ ...option, icon }));
}

/**
 * Hybrid listing toolbar: custom search/status/sort + DataViews view config.
 *
 * @param {{
 *   view: import('./viewToListingQuery').ListingView,
 *   onChangeView: (view: import('./viewToListingQuery').ListingView) => void,
 * }} props
 */
export function ListingToolbar({ view, onChangeView }) {
	const statusValue = getListingStatusValue(view);
	const sortValue = getListingSortValue(view);

	const statusOptions = useMemo(
		() =>
			optionsWithIcon(
				[
					{
						label: __('All statuses', 'modula-best-grid-gallery'),
						value: LISTING_STATUS_ALL,
					},
					{
						label: __('Published', 'modula-best-grid-gallery'),
						value: 'publish',
					},
					{
						label: __('Drafts', 'modula-best-grid-gallery'),
						value: 'draft',
					},
					{
						label: __('Private', 'modula-best-grid-gallery'),
						value: 'private',
					},
					{
						label: __('Trash', 'modula-best-grid-gallery'),
						value: 'trash',
					},
				],
				funnel
			),
		[]
	);

	const sortOptions = useMemo(
		() =>
			optionsWithIcon(
				[
					{
						label: __('Newest first', 'modula-best-grid-gallery'),
						value: LISTING_SORT_NEWEST,
					},
					{
						label: __('Oldest first', 'modula-best-grid-gallery'),
						value: LISTING_SORT_OLDEST,
					},
				],
				chevronUpDown
			),
		[]
	);

	const searchLabel = __('Search galleries…', 'modula-best-grid-gallery');

	return (
		<div className="modula-gallery-listing__toolbar">
			<div className="modula-gallery-listing__toolbar-row">
				<ListingSearch
					view={view}
					onChangeView={onChangeView}
					placeholder={searchLabel}
				/>
				<MenuSelect
					className="modula-gallery-listing__toolbar-filter modula-gallery-listing__toolbar-filter--status"
					value={statusValue}
					options={statusOptions}
					listLabel={__('Status', 'modula-best-grid-gallery')}
					onChange={(nextStatus) =>
						onChangeView(applyListingStatusFilter(view, nextStatus))
					}
				/>
				<MenuSelect
					className="modula-gallery-listing__toolbar-filter modula-gallery-listing__toolbar-filter--sort"
					value={sortValue}
					options={sortOptions}
					listLabel={__('Sort', 'modula-best-grid-gallery')}
					onChange={(nextSort) =>
						onChangeView(applyListingSort(view, nextSort))
					}
				/>
				<div className="modula-gallery-listing__view-settings">
					<DataViews.ViewConfig />
				</div>
			</div>
		</div>
	);
}
