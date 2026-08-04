/**
 * Sortable list of gallery filter names (Modula Pro classic `filters` field UI).
 */

import { __, _n, sprintf } from '@wordpress/i18n';
import { useMemo, useState } from '@wordpress/element';
import { Button, TextControl } from '@wordpress/components';
import { Icon, dragHandle, plus, trash } from '@wordpress/icons';
import { usePreviewReduxStoreItems } from '../../hooks/usePreviewReduxStoreItems';
import { buildFilterImageUsageCounts } from '../../utils/filterImageUsageCounts';
import { getGalleryPreviewReduxStore } from '../../utils/previewReduxStoreRef';
import { getModulaSettingsEditorConfig } from '../../config/modulaSettingsEditorConfig';
import { resolveGalleryAdminPostId } from '../../utils/resolveGalleryAdminPostId';
import { useGalleryBootstrapQuery } from '../../query/useGalleryBootstrapQuery';
import { applyCoreItemsToPreviewStore } from '../../utils/previewItemsCommit';
import { stripEditorPageBreaks } from 'gallery-shared/utils/editorPreviewPageBreaks';
import {
	normalizeGalleryFilterNames,
	stripOrphanedImageFiltersFromCoreItems,
	stripRemovedImageFiltersFromCoreItems,
} from '../../utils/syncImageFiltersWithGalleryFilterList';

const FILTER_LIST_HELPER = __(
	'Define the filter terms visitors can use. Images are matched using the filter labels set in each image’s metadata.',
	'modula-best-grid-gallery'
);

/**
 * @param {unknown} value
 * @return {string[]}
 */
function normalizeFilterList(value) {
	if (!Array.isArray(value)) {
		return [];
	}
	return value.map((x) => String(x));
}

/**
 * @param {string[]} list
 * @return {boolean}
 */
function isEmptyFilterList(list) {
	return list.length === 0;
}

/**
 * @param {Object}   props
 * @param {unknown}  props.value    `filters.filters` — string[]
 * @param {Function} props.onChange
 * @param {boolean}  props.disabled
 * @param {string}   [props.help]
 */
export default function FilterNameListControl({
	value,
	onChange,
	disabled,
	help,
}) {
	const list = normalizeFilterList(value);
	const showEmptyState = isEmptyFilterList(list);
	const [draggingIndex, setDraggingIndex] = useState(
		/** @type {number|null} */ (null)
	);
	const [dragOverIndex, setDragOverIndex] = useState(
		/** @type {number|null} */ (null)
	);

	const previewItems = usePreviewReduxStoreItems();
	const editorConfig = getModulaSettingsEditorConfig();
	const galleryId = resolveGalleryAdminPostId(editorConfig);
	const { data: bootstrap } = useGalleryBootstrapQuery(galleryId);
	const itemsForUsageCounts =
		previewItems.length > 0
			? previewItems
			: Array.isArray(bootstrap?.items)
				? bootstrap.items
				: [];
	const usageByFilter = useMemo(
		() => buildFilterImageUsageCounts(itemsForUsageCounts),
		[itemsForUsageCounts]
	);

	const syncRemovedFiltersOnImages = (removedNames) => {
		if (!removedNames.length) {
			return;
		}
		const store = getGalleryPreviewReduxStore();
		if (!store) {
			return;
		}
		const core = stripEditorPageBreaks(store.getState().items.items);
		const { items: nextCore, changed } =
			stripRemovedImageFiltersFromCoreItems(core, removedNames);
		if (changed) {
			applyCoreItemsToPreviewStore(store, nextCore);
		}
	};

	const syncImageFiltersToGalleryList = () => {
		const store = getGalleryPreviewReduxStore();
		if (!store) {
			return;
		}
		const galleryFilterNames = normalizeGalleryFilterNames(list);
		const core = stripEditorPageBreaks(store.getState().items.items);
		const { items: nextCore, changed } =
			stripOrphanedImageFiltersFromCoreItems(core, galleryFilterNames);
		if (changed) {
			applyCoreItemsToPreviewStore(store, nextCore);
		}
	};

	const commit = (next, { syncImages = true } = {}) => {
		const normalized = normalizeFilterList(next);
		const prevNames = normalizeGalleryFilterNames(list);
		const nextNames = normalizeGalleryFilterNames(normalized);
		const removedNames = prevNames.filter(
			(name) => !nextNames.includes(name)
		);

		onChange(isEmptyFilterList(normalized) ? [] : normalized);

		if (syncImages) {
			syncRemovedFiltersOnImages(removedNames);
		}
	};

	const updateAt = (index, raw) => {
		const next = [...list];
		next[index] = raw;
		commit(next, { syncImages: false });
	};

	const addRow = () => {
		commit([...list, '']);
	};

	const removeAt = (index) => {
		commit(list.filter((_, j) => j !== index));
	};

	const onDragStart = (e, index) => {
		e.dataTransfer.effectAllowed = 'move';
		e.dataTransfer.setData('text/plain', String(index));
		setDraggingIndex(index);
		setDragOverIndex(index);
	};

	const onDragEnd = () => {
		setDraggingIndex(null);
		setDragOverIndex(null);
	};

	const onDragOver = (e, index) => {
		e.preventDefault();
		e.dataTransfer.dropEffect = 'move';
		if (dragOverIndex !== index) {
			setDragOverIndex(index);
		}
	};

	const onDrop = (e, dropIndex) => {
		e.preventDefault();
		const from = parseInt(e.dataTransfer.getData('text/plain'), 10);
		setDraggingIndex(null);
		setDragOverIndex(null);
		if (!Number.isFinite(from) || from === dropIndex) {
			return;
		}
		if (
			from < 0 ||
			from >= list.length ||
			dropIndex < 0 ||
			dropIndex >= list.length
		) {
			return;
		}
		const next = [...list];
		const [item] = next.splice(from, 1);
		next.splice(dropIndex, 0, item);
		commit(next);
	};

	const helperText =
		typeof help === 'string' && help.trim() !== ''
			? help
			: FILTER_LIST_HELPER;

	return (
		<div className="modula-settings-editor__filter-name-list">
			{showEmptyState ? (
				<div
					className="modula-settings-editor__filter-name-list-empty"
					role="status"
				>
					<p className="modula-settings-editor__filter-name-list-empty-title">
						{__('No filters yet.', 'modula-best-grid-gallery')}
					</p>
					<p className="modula-settings-editor__filter-name-list-empty-desc">
						{__(
							'Add filters to let visitors narrow images by category.',
							'modula-best-grid-gallery'
						)}
					</p>
				</div>
			) : (
				<div
					className="modula-settings-editor__filter-name-list-box"
					role="list"
					aria-label={__(
						'Gallery filter labels',
						'modula-best-grid-gallery'
					)}
				>
					{list.map((row, i) => {
						const label = String(row).trim();
						const imageCount = label
							? (usageByFilter.get(label) ?? 0)
							: null;
						const rowClass = [
							'modula-settings-editor__filter-name-list-row',
							draggingIndex === i
								? 'modula-settings-editor__filter-name-list-row--dragging'
								: '',
							dragOverIndex === i && draggingIndex !== i
								? 'modula-settings-editor__filter-name-list-row--drag-over'
								: '',
						]
							.filter(Boolean)
							.join(' ');

						return (
							<div
								key={`filter-row-${i}`}
								className={rowClass}
								role="listitem"
								onDragOver={
									disabled
										? undefined
										: (ev) => onDragOver(ev, i)
								}
								onDrop={
									disabled ? undefined : (ev) => onDrop(ev, i)
								}
							>
								<button
									type="button"
									className="modula-settings-editor__filter-name-list-drag"
									aria-label={__(
										'Reorder filter',
										'modula-best-grid-gallery'
									)}
									disabled={disabled}
									draggable={!disabled}
									onDragStart={(ev) => onDragStart(ev, i)}
									onDragEnd={onDragEnd}
								>
									<Icon icon={dragHandle} size={18} />
								</button>
								<div className="modula-settings-editor__filter-name-list-input">
									<TextControl
										__next40pxDefaultSize
										__nextHasNoMarginBottom
										value={row}
										onChange={(v) => updateAt(i, v)}
										onBlur={syncImageFiltersToGalleryList}
										disabled={disabled}
										hideLabelFromVision
										label={__(
											'Filter name',
											'modula-best-grid-gallery'
										)}
										placeholder={__(
											'Filter name',
											'modula-best-grid-gallery'
										)}
									/>
								</div>
								{imageCount !== null ? (
									<span
										className="modula-settings-editor__filter-name-list-count"
										aria-hidden="true"
									>
										{sprintf(
											/* translators: %d: number of gallery images using this filter */
											_n(
												'%d image',
												'%d images',
												imageCount,
												'modula-best-grid-gallery'
											),
											imageCount
										)}
									</span>
								) : null}
								<Button
									type="button"
									variant="tertiary"
									icon={trash}
									label={
										label
											? sprintf(
													/* translators: %s: filter label */
													__(
														'Remove filter %s',
														'modula-best-grid-gallery'
													),
													label
												)
											: __(
													'Remove filter',
													'modula-best-grid-gallery'
												)
									}
									className="modula-settings-editor__filter-name-list-remove"
									disabled={disabled}
									onClick={() => removeAt(i)}
								/>
							</div>
						);
					})}
				</div>
			)}
			<Button
				type="button"
				variant="secondary"
				className="modula-settings-editor__filter-name-list-add"
				icon={plus}
				disabled={disabled}
				onClick={addRow}
			>
				{__('Add filter', 'modula-best-grid-gallery')}
			</Button>
			<p className="modula-settings-editor__filter-name-list-help">
				{helperText}
			</p>
		</div>
	);
}
