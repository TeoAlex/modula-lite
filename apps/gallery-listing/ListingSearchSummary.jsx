import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import { clearListingSearch } from './listingToolbarView';

/**
 * Search-results row shown while a title/ID search is active.
 *
 * @param {{
 *   view: import('./viewToListingQuery').ListingView,
 *   total: number,
 *   onChangeView: (view: import('./viewToListingQuery').ListingView) => void,
 * }} props
 */
export function ListingSearchSummary({ view, total, onChangeView }) {
	const query = typeof view.search === 'string' ? view.search.trim() : '';
	if (!query) {
		return null;
	}

	const summary =
		1 === total
			? sprintf(
					/* translators: %s: search query */
					__(
						'1 result matching “%s” in gallery titles and IDs.',
						'modula-best-grid-gallery'
					),
					query
				)
			: sprintf(
					/* translators: 1: result count, 2: search query */
					__(
						'%1$s results matching “%2$s” in gallery titles and IDs.',
						'modula-best-grid-gallery'
					),
					total,
					query
				);

	return (
		<div className="modula-gallery-listing__search-summary">
			<p className="modula-gallery-listing__search-summary-text">
				{summary}
			</p>
			<Button
				variant="link"
				className="modula-gallery-listing__search-summary-clear"
				onClick={() => onChangeView(clearListingSearch(view))}
			>
				{__('Clear search', 'modula-best-grid-gallery')}
			</Button>
		</div>
	);
}
