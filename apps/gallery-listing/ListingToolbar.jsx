import { DataViews } from '@wordpress/dataviews/wp';
import { ListingClearTrashButton } from './ListingClearTrashButton';
import { ListingSearch } from './ListingSearch';
import { ListingSortFilter } from './ListingSortFilter';
import { ListingStatusFilter } from './ListingStatusFilter';
import { shouldShowClearTrashForView } from './listingClearTrash';
import { __ } from '@wordpress/i18n';

/**
 * Hybrid listing toolbar: custom search/status/sort + DataViews view config.
 *
 * @param {{
 *   view: import('./viewToListingQuery').ListingView,
 *   onChangeView: (view: import('./viewToListingQuery').ListingView) => void,
 *   statusCounts?: import('./ListingStatusFilter').ListingStatusCounts|null,
 *   hasAlbums?: boolean,
 *   isPro?: boolean,
 *   deleteListingRows?: (items: Object[]) => Promise<unknown>,
 * }} props
 */
export function ListingToolbar({
	view,
	onChangeView,
	statusCounts = null,
	hasAlbums = false,
	isPro = false,
	deleteListingRows,
}) {
	const searchLabel = __('Search galleries…', 'modula-best-grid-gallery');
	const showClearTrash = shouldShowClearTrashForView(view, statusCounts);

	return (
		<div className="modula-gallery-listing__toolbar">
			<div className="modula-gallery-listing__toolbar-row">
				<ListingSearch
					view={view}
					onChangeView={onChangeView}
					placeholder={searchLabel}
				/>
				{showClearTrash && typeof deleteListingRows === 'function' ? (
					<ListingClearTrashButton
						deleteListingRows={deleteListingRows}
					/>
				) : null}
				<div className="modula-gallery-listing__toolbar-actions">
					<ListingStatusFilter
						view={view}
						onChangeView={onChangeView}
						statusCounts={statusCounts}
						hasAlbums={hasAlbums}
						isPro={isPro}
					/>
					<ListingSortFilter
						view={view}
						onChangeView={onChangeView}
					/>
					<div className="modula-gallery-listing__view-settings">
						<DataViews.ViewConfig />
					</div>
				</div>
			</div>
		</div>
	);
}
