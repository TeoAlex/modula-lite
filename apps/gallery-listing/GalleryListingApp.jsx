import { useEffect, useMemo, useRef, useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { DataViews } from '@wordpress/dataviews/wp';
import { Button } from 'shared-ui/button/Button';
import { getGalleryListingConfig } from './config';
import { getListingActions } from './getListingActions';
import { getListingFields } from './fields';
import { ListingSearchSummary } from './ListingSearchSummary';
import { ListingToolbar } from './ListingToolbar';
import { mergePersistedListingView } from './listingViewPersistence';
import { getActiveListingSearch } from './listingToolbarView';
import { useDuplicateListingRowMutation } from './query/useDuplicateListingRowMutation';
import { useListingQuery } from './query/useListingQuery';
import { useListingRowLifecycleMutation } from './query/useListingRowLifecycleMutation';
import { useListingViewMutation } from './query/useListingViewMutation';
import { useListingViewQuery } from './query/useListingViewQuery';
import { DEFAULT_LISTING_VIEW } from './viewToListingQuery';

const DEFAULT_LAYOUTS = {
	table: {
		layout: {
			primaryField: 'gallery',
		},
	},
	grid: {
		layout: {
			previewSize: 200,
		},
	},
};

/**
 * Gallery listing app shell.
 */
export default function GalleryListingApp() {
	const config = getGalleryListingConfig();
	const viewQuery = useListingViewQuery();
	const viewMutation = useListingViewMutation();
	const [view, setView] = useState(DEFAULT_LISTING_VIEW);
	const [viewReady, setViewReady] = useState(false);
	const [selection, setSelection] = useState([]);
	const saveTimerRef = useRef(null);
	const { data, isLoading, isError, error } = useListingQuery(view);
	const duplicateMutation = useDuplicateListingRowMutation();
	const lifecycleMutation = useListingRowLifecycleMutation();
	const fields = useMemo(
		() => getListingFields({ hasAlbums: config.hasAlbums }),
		[config.hasAlbums]
	);
	const actions = useMemo(
		() =>
			getListingActions({
				duplicateListingRow: (item) =>
					duplicateMutation.mutateAsync(item),
				trashListingRows: (items) =>
					lifecycleMutation
						.mutateAsync({ action: 'trash', items })
						.then(() => setSelection([])),
				restoreListingRows: (items) =>
					lifecycleMutation
						.mutateAsync({ action: 'restore', items })
						.then(() => setSelection([])),
				deleteListingRows: (items) =>
					lifecycleMutation
						.mutateAsync({ action: 'delete', items })
						.then(() => setSelection([])),
			}),
		// mutateAsync identities are stable enough for this shell.
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[duplicateMutation.mutateAsync, lifecycleMutation.mutateAsync]
	);

	useEffect(() => {
		if (viewReady || viewQuery.isLoading) {
			return;
		}
		setView(mergePersistedListingView(viewQuery.data));
		setViewReady(true);
	}, [viewQuery.data, viewQuery.isLoading, viewReady]);

	useEffect(() => {
		return () => {
			if (saveTimerRef.current) {
				window.clearTimeout(saveTimerRef.current);
			}
		};
	}, []);

	const handleChangeView = (nextView) => {
		setView(nextView);
		if (!viewReady) {
			return;
		}
		if (saveTimerRef.current) {
			window.clearTimeout(saveTimerRef.current);
		}
		saveTimerRef.current = window.setTimeout(() => {
			viewMutation.mutate(nextView);
		}, 400);
	};

	const rows = data?.rows || [];
	const pagination = data?.pagination || {
		total: 0,
		pages: 0,
		page: 1,
		perPage: view.perPage || 20,
	};
	const totals = data?.totals || { rows: 0, items: 0 };
	const isMutating =
		duplicateMutation.isPending || lifecycleMutation.isPending;
	const listingBusy =
		!viewReady || viewQuery.isLoading || isLoading || isMutating;

	const hasActiveQuery =
		Boolean(getActiveListingSearch(view)) ||
		(Array.isArray(view.filters) && view.filters.length > 0);
	const activeSearch = getActiveListingSearch(view);

	return (
		<div className="modula-gallery-listing">
			<header className="modula-gallery-listing__header">
				<div className="modula-gallery-listing__header-text">
					<h1 className="modula-gallery-listing__title-heading">
						{__('Galleries', 'modula-best-grid-gallery')}
					</h1>
					<p className="modula-gallery-listing__counts">
						{formatListingCounts(totals.rows, totals.items)}
					</p>
				</div>
				<div className="modula-gallery-listing__header-actions">
					{config.newGalleryUrl ? (
						<Button variant="primary" href={config.newGalleryUrl}>
							{__('+ New gallery', 'modula-best-grid-gallery')}
						</Button>
					) : null}
					{config.canCreateAlbum && config.newAlbumUrl ? (
						<Button variant="ghost" href={config.newAlbumUrl}>
							{__('+ New album', 'modula-best-grid-gallery')}
						</Button>
					) : null}
				</div>
			</header>

			{isError ? (
				<p className="modula-gallery-listing__error" role="alert">
					{error?.message ||
						__(
							'Could not load galleries.',
							'modula-best-grid-gallery'
						)}
				</p>
			) : null}

			{viewReady &&
			!listingBusy &&
			!isError &&
			rows.length === 0 &&
			!hasActiveQuery ? (
				<div className="modula-gallery-listing__empty">
					<p>
						{config.hasAlbums
							? __(
									'No galleries or albums yet.',
									'modula-best-grid-gallery'
								)
							: __(
									'No galleries yet.',
									'modula-best-grid-gallery'
								)}
					</p>
					{config.newGalleryUrl ? (
						<Button variant="primary" href={config.newGalleryUrl}>
							{__('+ New gallery', 'modula-best-grid-gallery')}
						</Button>
					) : null}
					{config.canCreateAlbum && config.newAlbumUrl ? (
						<Button variant="ghost" href={config.newAlbumUrl}>
							{__('+ New album', 'modula-best-grid-gallery')}
						</Button>
					) : null}
				</div>
			) : viewReady ? (
				<DataViews
					data={rows}
					fields={fields}
					view={view}
					onChangeView={handleChangeView}
					actions={actions}
					selection={selection}
					onChangeSelection={setSelection}
					paginationInfo={{
						totalItems: pagination.total,
						totalPages: Math.max(1, pagination.pages),
					}}
					defaultLayouts={DEFAULT_LAYOUTS}
					getItemId={(item) => `${item.type}-${item.id}`}
					isLoading={listingBusy}
					search={false}
				>
					<ListingToolbar
						view={view}
						onChangeView={handleChangeView}
					/>
					{activeSearch ? (
						<ListingSearchSummary
							view={view}
							total={pagination.total}
							onChangeView={handleChangeView}
						/>
					) : null}
					<DataViews.Layout />
					<DataViews.Footer />
				</DataViews>
			) : null}
		</div>
	);
}

/**
 * @param {number} rows
 * @param {number} items
 * @return {string}
 */
function formatListingCounts(rows, items) {
	const galleryLabel =
		1 === rows
			? __('1 gallery', 'modula-best-grid-gallery')
			: `${rows} ${__('galleries', 'modula-best-grid-gallery')}`;
	const itemLabel =
		1 === items
			? __('1 item', 'modula-best-grid-gallery')
			: `${items} ${__('items', 'modula-best-grid-gallery')}`;
	return `${galleryLabel} · ${itemLabel}`;
}
