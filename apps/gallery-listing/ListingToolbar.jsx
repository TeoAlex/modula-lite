import { __experimentalHStack as HStack, SelectControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { DataViews } from '@wordpress/dataviews/wp';
import {
	LISTING_SORT_NEWEST,
	LISTING_SORT_OLDEST,
	LISTING_STATUS_ALL,
	applyListingSort,
	applyListingStatusFilter,
	getListingSortValue,
	getListingStatusValue,
} from './listingToolbarView';

/**
 * Hybrid listing toolbar: DataViews search + custom status/sort + view config.
 *
 * @param {{
 *   view: import('./viewToListingQuery').ListingView,
 *   onChangeView: (view: import('./viewToListingQuery').ListingView) => void,
 * }} props
 */
export function ListingToolbar({ view, onChangeView }) {
	const statusValue = getListingStatusValue(view);
	const sortValue = getListingSortValue(view);

	const statusOptions = [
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
	];

	const sortOptions = [
		{
			label: __('Newest first', 'modula-best-grid-gallery'),
			value: LISTING_SORT_NEWEST,
		},
		{
			label: __('Oldest first', 'modula-best-grid-gallery'),
			value: LISTING_SORT_OLDEST,
		},
	];

	return (
		<HStack
			alignment="top"
			justify="space-between"
			className="modula-gallery-listing__toolbar dataviews__view-actions"
			spacing={2}
		>
			<HStack
				justify="start"
				expanded={false}
				className="modula-gallery-listing__toolbar-primary"
				spacing={2}
			>
				<DataViews.Search
					label={__(
						'Search galleries…',
						'modula-best-grid-gallery'
					)}
				/>
				<SelectControl
					className="modula-gallery-listing__toolbar-select"
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					hideLabelFromVision
					label={__('Status', 'modula-best-grid-gallery')}
					value={statusValue}
					options={statusOptions}
					onChange={(nextStatus) =>
						onChangeView(
							applyListingStatusFilter(view, nextStatus)
						)
					}
				/>
				<SelectControl
					className="modula-gallery-listing__toolbar-select"
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					hideLabelFromVision
					label={__('Sort', 'modula-best-grid-gallery')}
					value={sortValue}
					options={sortOptions}
					onChange={(nextSort) =>
						onChangeView(applyListingSort(view, nextSort))
					}
				/>
			</HStack>
			<HStack spacing={1} expanded={false} style={{ flexShrink: 0 }}>
				<DataViews.ViewConfig />
			</HStack>
		</HStack>
	);
}
