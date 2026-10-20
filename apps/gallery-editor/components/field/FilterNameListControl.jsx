/**
 * Gallery filter names as chips (rename, count, remove), then a "New
 * filter" field and Add (canvas).
 */

import { asGalleryItemList } from 'gallery-shared/preview';
import { __, _n, sprintf } from '@wordpress/i18n';
import { useMemo, useState } from '@wordpress/element';
import { Button, Chip, TextInput } from 'admin-ui';
import { usePreviewReduxStoreItems } from '../../hooks/usePreviewReduxStoreItems';
import { buildFilterImageUsageCounts } from '../../utils/filterImageUsageCounts';
import { getGalleryPreviewReduxStore } from '../../utils/previewReduxStoreRef';
import { getModulaSettingsEditorConfig } from '../../config/modulaSettingsEditorConfig';
import { resolveGalleryAdminPostId } from '../../utils/resolveGalleryAdminPostId';
import { useGalleryBootstrapQuery } from '../../query/useGalleryBootstrapQuery';
import { commitPreviewCatalog } from '../../utils/previewItemsCommit';
import {
	normalizeGalleryFilterNames,
	stripOrphanedImageFiltersFromCoreItems,
	stripRemovedImageFiltersFromCoreItems,
} from '../../utils/syncImageFiltersWithGalleryFilterList';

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
	const hasFilters = !isEmptyFilterList(list);
	const [editingIndex, setEditingIndex] = useState(
		/** @type {number|null} */ (null)
	);
	const [draft, setDraft] = useState('');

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
		const core = asGalleryItemList(store.getState().items.items);
		const { items: nextCore, changed } =
			stripRemovedImageFiltersFromCoreItems(core, removedNames);
		if (changed) {
			commitPreviewCatalog(store, nextCore);
		}
	};

	const syncImageFiltersToGalleryList = () => {
		const store = getGalleryPreviewReduxStore();
		if (!store) {
			return;
		}
		const galleryFilterNames = normalizeGalleryFilterNames(list);
		const core = asGalleryItemList(store.getState().items.items);
		const { items: nextCore, changed } =
			stripOrphanedImageFiltersFromCoreItems(core, galleryFilterNames);
		if (changed) {
			commitPreviewCatalog(store, nextCore);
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

	// A blank or repeated name cannot be added: Add stays disabled and the
	// draft stays to fix.
	const draftName = draft.trim();
	const canAddDraft =
		draftName !== '' &&
		!normalizeGalleryFilterNames(list).includes(draftName);
	const addDraft = () => {
		if (!canAddDraft) {
			return;
		}
		commit([...list, draftName], { syncImages: false });
		setDraft('');
	};

	const removeAt = (index) => {
		if (editingIndex === index) {
			setEditingIndex(null);
		} else if (editingIndex !== null && editingIndex > index) {
			setEditingIndex(editingIndex - 1);
		}
		commit(list.filter((_, j) => j !== index));
	};

	// The field's help lives in the row's ⓘ tip (canvas); only an explicit
	// `help` shows under the chips.
	const helperText = typeof help === 'string' ? help.trim() : '';

	return (
		<div className="modula-settings-editor__filter-name-list modula-settings-editor__filter-name-list--chips">
			{hasFilters ? (
				<div
					className="modula-settings-editor__filter-name-list-chips"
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
							: 0;
						const isEditing = editingIndex === i;

						if (isEditing) {
							return (
								<div
									key={`filter-edit-${i}`}
									className="modula-settings-editor__filter-name-list-chip-edit"
									role="listitem"
								>
									<TextInput
										value={row}
										disabled={disabled}
										autoFocus
										aria-label={__(
											'Filter name',
											'modula-best-grid-gallery'
										)}
										placeholder={__(
											'Filter name',
											'modula-best-grid-gallery'
										)}
										onChange={(v) => updateAt(i, v)}
										onBlur={() => {
											setEditingIndex(null);
											syncImageFiltersToGalleryList();
										}}
										onKeyDown={(event) => {
											if (event.key === 'Enter') {
												event.preventDefault();
												setEditingIndex(null);
												syncImageFiltersToGalleryList();
											}
											if (event.key === 'Escape') {
												event.preventDefault();
												setEditingIndex(null);
											}
										}}
									/>
								</div>
							);
						}

						const chipName =
							label ||
							__('Filter name', 'modula-best-grid-gallery');
						return (
							<span
								key={`filter-chip-${i}`}
								className="modula-settings-editor__filter-name-list-chip-wrap"
								role="listitem"
							>
								<Chip
									className="modula-settings-editor__filter-name-list-chip"
									disabled={disabled}
									removeLabel={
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
									onRemove={
										disabled ? undefined : () => removeAt(i)
									}
								>
									<button
										type="button"
										className="modula-settings-editor__filter-name-list-chip-edit"
										disabled={disabled}
										aria-label={sprintf(
											/* translators: 1: filter label, 2: number of images with it. */
											_n(
												'Rename filter %1$s (%2$d image)',
												'Rename filter %1$s (%2$d images)',
												imageCount,
												'modula-best-grid-gallery'
											),
											chipName,
											imageCount
										)}
										onClick={() => setEditingIndex(i)}
									>
										{chipName}
										<span
											className="modula-settings-editor__filter-name-list-chip-count"
											aria-hidden="true"
										>
											{imageCount}
										</span>
									</button>
								</Chip>
							</span>
						);
					})}
				</div>
			) : null}
			{/* Not a <form>: the metabox editor already sits in WP's post form. */}
			<div className="modula-settings-editor__filter-name-list-add">
				<TextInput
					value={draft}
					disabled={disabled}
					aria-label={__(
						'New filter name',
						'modula-best-grid-gallery'
					)}
					placeholder={__('New filter', 'modula-best-grid-gallery')}
					onChange={setDraft}
					onKeyDown={(event) => {
						if (event.key === 'Enter') {
							event.preventDefault();
							addDraft();
						}
					}}
				/>
				<Button disabled={disabled || !canAddDraft} onClick={addDraft}>
					{__('Add', 'modula-best-grid-gallery')}
				</Button>
			</div>
			{helperText ? (
				<p className="modula-settings-editor__filter-name-list-help">
					{helperText}
				</p>
			) : null}
		</div>
	);
}
