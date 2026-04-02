/**
 * Modula Gallery - useGalleryActions hook
 * Single entry point for pagination/filtering: uses RTK Query for server-side,
 * sync actions for client-side. No thunks.
 *
 * @package
 */

import { useDispatch, useSelector } from 'react-redux';
import { useLazyGetItemsQuery } from '../store/api/galleryApi';
import { filterItems, getPageSlice } from '../store/clientLogic';
import {
	setItems,
	setFilteredItems,
	clearFilteredItems,
} from '../store/slices/itemsSlice';
import { setPage, setPaginationTotals } from '../store/slices/paginationSlice';
import { setActiveFilters } from '../store/slices/filteringSlice';

/**
 * Hook that returns goToPage, loadMore, applyFilter, removeFilter, clearFilters.
 * Server-side: dispatches RTK Query getItems; client-side: dispatches sync actions.
 */
export function useGalleryActions() {
	const dispatch = useDispatch();
	const [triggerGetItems] = useLazyGetItemsQuery();
	const fetchFunction = useSelector((s) => s.gallery.fetchFunction);
	const items = useSelector((s) => s.items);
	const pagination = useSelector((s) => s.pagination);
	const filtering = useSelector((s) => s.filtering);

	function goToPage(page) {
		if (!pagination.enabled || pagination.mode === 'infinite-scroll') {
			return;
		}
		if (page < 1 || page > pagination.totalPages) {
			return;
		}

		dispatch(setPage(page));

		if (pagination.type === 'client') {
			const toPaginate =
				items.filteredItems !== null
					? items.filteredItems
					: items.originalItems;
			const pageItems = getPageSlice(
				toPaginate,
				page,
				pagination.perPage
			);
			dispatch(setItems(pageItems));
			return;
		}

		triggerGetItems({
			type: 'pagination',
			mode: 'page',
			page,
			perPage: pagination.perPage,
			filters: filtering.activeFilters,
		});
	}

	function loadMore() {
		if (
			pagination.mode !== 'infinite-scroll' ||
			pagination.loading ||
			!pagination.hasMore
		) {
			return;
		}
		if (typeof fetchFunction !== 'function') {
			return;
		}

		triggerGetItems({
			type: 'pagination',
			mode: 'infinite-scroll',
			page: pagination.currentPage + 1,
			perPage: pagination.perPage,
			filters: filtering.activeFilters,
		});
	}

	function applyFilter(filterKey, filterValue) {
		if (!filtering.enabled) {
			return;
		}

		const existing = filtering.activeFilters.findIndex(
			(f) => f.key === filterKey
		);
		const newFilters = [...filtering.activeFilters];
		if (existing >= 0) {
			newFilters[existing] = { key: filterKey, value: filterValue };
		} else {
			newFilters.push({ key: filterKey, value: filterValue });
		}
		dispatch(setActiveFilters(newFilters));

		if (filtering.type === 'client') {
			let filtered = items.originalItems;
			newFilters.forEach((f) => {
				filtered = filterItems(filtered, f.key, f.value);
			});
			dispatch(setFilteredItems(filtered));
			const totalItems = filtered.length;
			const totalPages = Math.ceil(totalItems / pagination.perPage) || 1;
			dispatch(setPaginationTotals({ totalItems, totalPages }));
			dispatch(setPage(1));
			const pageItems = getPageSlice(filtered, 1, pagination.perPage);
			dispatch(setItems(pageItems));
			return;
		}

		triggerGetItems({
			type: 'filter',
			page: 1,
			perPage: pagination.perPage,
			filters: newFilters,
		});
	}

	function removeFilter(filterKey) {
		if (!filtering.enabled) {
			return;
		}

		const newFilters = filtering.activeFilters.filter(
			(f) => f.key !== filterKey
		);
		dispatch(setActiveFilters(newFilters));

		if (filtering.type === 'client') {
			dispatch(clearFilteredItems());
			if (newFilters.length === 0) {
				const pageItems = getPageSlice(
					items.originalItems,
					pagination.currentPage,
					pagination.perPage
				);
				dispatch(setItems(pageItems));
				dispatch(
					setPaginationTotals({
						totalItems: items.originalItems.length,
						totalPages:
							Math.ceil(
								items.originalItems.length / pagination.perPage
							) || 1,
					})
				);
			} else {
				let filtered = items.originalItems;
				newFilters.forEach((f) => {
					filtered = filterItems(filtered, f.key, f.value);
				});
				dispatch(setFilteredItems(filtered));
				dispatch(setPage(1));
				const pageItems = getPageSlice(filtered, 1, pagination.perPage);
				dispatch(setItems(pageItems));
				dispatch(
					setPaginationTotals({
						totalItems: filtered.length,
						totalPages:
							Math.ceil(filtered.length / pagination.perPage) ||
							1,
					})
				);
			}
			return;
		}

		triggerGetItems({
			type: 'filter',
			page: 1,
			perPage: pagination.perPage,
			filters: newFilters,
		});
	}

	function clearFilters() {
		if (!filtering.enabled) {
			return;
		}

		dispatch(setActiveFilters([]));
		dispatch(clearFilteredItems());

		if (filtering.type === 'client') {
			const pageItems = getPageSlice(
				items.originalItems,
				1,
				pagination.perPage
			);
			dispatch(setItems(pageItems));
			dispatch(setPage(1));
			dispatch(
				setPaginationTotals({
					totalItems: items.originalItems.length,
					totalPages:
						Math.ceil(
							items.originalItems.length / pagination.perPage
						) || 1,
				})
			);
			return;
		}

		triggerGetItems({
			type: 'filter',
			page: 1,
			perPage: pagination.perPage,
			filters: [],
		});
	}

	return {
		goToPage,
		loadMore,
		applyFilter,
		removeFilter,
		clearFilters,
	};
}
