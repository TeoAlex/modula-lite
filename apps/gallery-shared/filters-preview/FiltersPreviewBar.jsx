/**
 * Filter bar for the settings-editor filters preview, shared by the gallery
 * editor and the Albums editor. Exactly one chip is current: All or the
 * Selected-by-default filter until a chip is clicked
 * (`useFiltersPreviewSelection`, held by the caller).
 *
 * @package
 */
import {
	FILTER_SELECT_ALL_VALUE,
	buildFilterBarContainerClasses,
	buildFilterSelectOptions,
	buildFilteringFromSettings,
	isFilterBarPhoneViewport,
	normalizeFilterBarEntry,
	resolveFilterBarCollapsibleActionText,
	resolveFilterSelectValue,
	shouldUseCollapsibleFilterBar,
	shouldUseFilterDropdown,
} from '../utils/filterBarModel';
import {
	buildFilterImageUsageCounts,
	countFilterableGalleryImages,
	formatFilterCountToken,
} from '../utils/filterImageUsageCounts';
import { useCallback, useId, useMemo, useState } from '@wordpress/element';
import { parseFiltersPreviewKey } from './filtersPreviewSelection';

/**
 * @param {{
 *   label: string,
 *   count: number|null|undefined,
 *   showCount: boolean,
 * }} props
 */
function FilterPreviewLabel({ label, count, showCount }) {
	if (!showCount || count === undefined || count === null) {
		return label;
	}
	return (
		<>
			{label}{' '}
			<span className="modula_menu__count">
				{formatFilterCountToken(count)}
			</span>
		</>
	);
}

/**
 * @param {{
 *   groupedSettings: Object,
 *   previewViewport?: 'desktop'|'tablet'|'mobile',
 *   items: Object[],
 *   currentKey: string,
 *   allIsCurrent: boolean,
 *   onSelectKey: (key: string) => void,
 *   ariaLabel?: string,
 * }} props `items`: the rows the chips count (gallery images, album members).
 */
export default function FiltersPreviewBar({
	groupedSettings,
	previewViewport = 'desktop',
	items,
	currentKey,
	allIsCurrent,
	onSelectKey,
	ariaLabel = 'Gallery filters',
}) {
	const filtersSettings = groupedSettings?.filters || {};
	const { availableFilters } = useMemo(
		() => buildFilteringFromSettings(groupedSettings),
		[groupedSettings]
	);

	const hideAllFilter = !!filtersSettings.hideAllFilter;
	const showFilterCount = filtersSettings.showFilterCount !== false;
	const allLabel =
		typeof filtersSettings.allFilterLabel === 'string' &&
		filtersSettings.allFilterLabel.trim() !== ''
			? filtersSettings.allFilterLabel.trim()
			: 'All';

	const filterCounts = useMemo(
		() => buildFilterImageUsageCounts(items),
		[items]
	);
	const allCount = useMemo(
		() => countFilterableGalleryImages(items),
		[items]
	);

	const defaultActive = useMemo(() => {
		const raw = filtersSettings.defaultActiveFilter;
		return typeof raw === 'string' ? raw.trim() : '';
	}, [filtersSettings.defaultActiveFilter]);

	const listId = useId();
	const isPhone = isFilterBarPhoneViewport({}, previewViewport);
	const [collapseOpen, setCollapseOpen] = useState(false);

	const dropdownFilters = !!filtersSettings.dropdownFilters;
	const enableMobileDropdownFilters =
		!!filtersSettings.enableMobileDropdownFilters;
	const enableCollapsibleFilters = !!filtersSettings.enableCollapsibleFilters;

	const useCollapsible = shouldUseCollapsibleFilterBar({
		enableCollapsibleFilters,
		dropdownFilters,
		enableMobileDropdownFilters,
		isPhone,
	});

	// A bar that stops collapsing forgets it was open (adjusted while
	// rendering, so it opens collapsed again).
	if (!useCollapsible && collapseOpen) {
		setCollapseOpen(false);
	}

	const selectOptions = useMemo(
		() =>
			buildFilterSelectOptions({
				availableFilters,
				hideAllFilter,
				allLabel,
				showFilterCount,
				filterCounts,
				allCount,
			}),
		[
			availableFilters,
			hideAllFilter,
			allLabel,
			showFilterCount,
			filterCounts,
			allCount,
		]
	);

	const previewActiveFilters = useMemo(
		() => parseFiltersPreviewKey(currentKey),
		[currentKey]
	);

	const selectValue = useMemo(
		() =>
			resolveFilterSelectValue({
				options: selectOptions,
				activeFilters: previewActiveFilters,
				defaultActive: currentKey === 'all' ? 'All' : defaultActive,
				hideAllFilter,
			}),
		[
			selectOptions,
			previewActiveFilters,
			currentKey,
			defaultActive,
			hideAllFilter,
		]
	);

	const handleSelectChange = useCallback(
		(next) => {
			if (next === FILTER_SELECT_ALL_VALUE) {
				onSelectKey('all');
				return;
			}
			const opt = selectOptions.find((o) => o.value === next);
			if (!opt || opt.key === undefined) {
				return;
			}
			onSelectKey(`${opt.key}:${opt.filterValue ?? ''}`);
		},
		[selectOptions, onSelectKey]
	);

	if (!availableFilters.length) {
		return null;
	}

	const containerClass = buildFilterBarContainerClasses();
	const useDropdown = shouldUseFilterDropdown({
		dropdownFilters,
		enableMobileDropdownFilters,
		isPhone,
	});
	const collapseLabel =
		resolveFilterBarCollapsibleActionText(filtersSettings);

	const collapseToggle = useCollapsible ? (
		<button
			type="button"
			className={`filters__collapse-toggle${
				collapseOpen ? ' is-open' : ''
			}`}
			aria-expanded={collapseOpen}
			aria-controls={listId}
			onClick={() => setCollapseOpen((open) => !open)}
		>
			{collapseLabel}
		</button>
	) : null;

	const collapseClass = useCollapsible
		? ` filters--collapsible${collapseOpen ? '' : ' filters--collapsed'}`
		: '';

	if (useDropdown) {
		return (
			<div
				className={`${containerClass} filters--dropdown`}
				role="group"
				aria-label={ariaLabel}
			>
				{/* The visitor's native dropdown (gallery-shared FilterBar), so the
				    artboard shows what the frontend renders. */}
				<select
					className="filters__select modula-gallery-takeover__filters-preview-select"
					value={selectValue}
					onChange={(event) => handleSelectChange(event.target.value)}
					aria-label={ariaLabel}
				>
					{selectOptions.map((opt) => (
						<option
							key={String(opt.value)}
							value={String(opt.value)}
							disabled={Boolean(opt.disabled)}
						>
							{opt.label}
						</option>
					))}
				</select>
			</div>
		);
	}

	const menuItems = [];

	if (!hideAllFilter) {
		menuItems.push(
			<li
				key="filter-all"
				className={`modula_menu__item${
					allIsCurrent ? ' modula_menu__item--current' : ''
				}`}
			>
				<button
					type="button"
					data-filter="all"
					className={`modula_menu__link${
						allIsCurrent ? ' selected' : ''
					}`}
					onClick={() => onSelectKey('all')}
					aria-current={allIsCurrent ? 'true' : undefined}
				>
					<FilterPreviewLabel
						label={allLabel}
						count={allCount}
						showCount={showFilterCount}
					/>
				</button>
			</li>
		);
	}

	availableFilters.forEach((filter, index) => {
		const entry = normalizeFilterBarEntry(filter, index);
		const itemKey = `${entry.key}:${entry.value ?? ''}`;
		const selected = currentKey === itemKey && !allIsCurrent;

		menuItems.push(
			<li
				key={`${itemKey}-${index}`}
				className={`modula_menu__item${
					selected ? ' modula_menu__item--current' : ''
				}`}
			>
				<button
					type="button"
					data-filter={String(entry.value || entry.label)}
					className={`modula_menu__link${
						selected ? ' selected' : ''
					}`}
					onClick={() => onSelectKey(itemKey)}
					aria-current={selected ? 'true' : undefined}
				>
					<FilterPreviewLabel
						label={entry.label}
						count={
							filterCounts.get(
								String(entry.value || entry.label || '')
							) || 0
						}
						showCount={showFilterCount}
					/>
				</button>
			</li>
		);
	});

	return (
		<div
			className={`${containerClass}${collapseClass}`}
			role="group"
			aria-label={ariaLabel}
		>
			{collapseToggle}
			{/* eslint-disable-next-line jsx-a11y/no-redundant-roles -- Safari drops the list role of a list-style: none list; the visitor's bar keeps it too. */}
			<ul className="modula_menu__list" id={listId} role="list">
				{menuItems}
			</ul>
		</div>
	);
}
