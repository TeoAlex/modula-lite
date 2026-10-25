/**
 * Filter bar for the settings-editor filters preview, shared by the gallery
 * editor and the Albums editor. A preview only, with no function in the
 * editor (maintainer, 2026-10-25, Lite ticket 85): nothing in it can be
 * clicked or focused. The current chip is the one the preview opens on
 * (`initialFiltersPreviewKey`), and a collapsible bar stays closed, as the
 * visitor's bar opens on load.
 *
 * @package
 */
import {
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
import { useMemo } from '@wordpress/element';
import {
	initialFiltersPreviewKey,
	parseFiltersPreviewKey,
} from './filtersPreviewSelection';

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
 *   ariaLabel?: string,
 * }} props `items`: the rows the chips count (gallery images, album members).
 */
export default function FiltersPreviewBar({
	groupedSettings,
	previewViewport = 'desktop',
	items,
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

	const currentKey = useMemo(
		() => initialFiltersPreviewKey(groupedSettings),
		[groupedSettings]
	);

	const dropdownFilters = !!filtersSettings.dropdownFilters;
	const enableMobileDropdownFilters =
		!!filtersSettings.enableMobileDropdownFilters;
	const enableCollapsibleFilters = !!filtersSettings.enableCollapsibleFilters;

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

	if (!availableFilters.length) {
		return null;
	}

	const allIsCurrent = currentKey === 'all';
	const isPhone = isFilterBarPhoneViewport({}, previewViewport);
	const containerClass = buildFilterBarContainerClasses();
	const useDropdown = shouldUseFilterDropdown({
		dropdownFilters,
		enableMobileDropdownFilters,
		isPhone,
	});
	const useCollapsible = shouldUseCollapsibleFilterBar({
		enableCollapsibleFilters,
		dropdownFilters,
		enableMobileDropdownFilters,
		isPhone,
	});
	const collapseLabel =
		resolveFilterBarCollapsibleActionText(filtersSettings);

	// A disabled button, not a span: the visitor's `.filters button` chrome
	// draws the toggle's frame.
	const collapseToggle = useCollapsible ? (
		<button type="button" className="filters__collapse-toggle" disabled>
			{collapseLabel}
		</button>
	) : null;

	const collapseClass = useCollapsible
		? ' filters--collapsible filters--collapsed'
		: '';

	if (useDropdown) {
		return (
			<div
				className={`${containerClass} filters--dropdown`}
				role="group"
				aria-label={ariaLabel}
			>
				{/* The visitor's native dropdown (gallery-shared FilterBar), so the
				    artboard shows what the frontend renders. Disabled, as the
				    preview filters nothing; styled as the enabled one. */}
				<select
					className="filters__select modula-gallery-takeover__filters-preview-select"
					value={selectValue}
					disabled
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
				<span
					data-filter="all"
					className={`modula_menu__link${
						allIsCurrent ? ' selected' : ''
					}`}
					aria-current={allIsCurrent ? 'true' : undefined}
				>
					<FilterPreviewLabel
						label={allLabel}
						count={allCount}
						showCount={showFilterCount}
					/>
				</span>
			</li>
		);
	}

	availableFilters.forEach((filter, index) => {
		const entry = normalizeFilterBarEntry(filter, index);
		const itemKey = `${entry.key}:${entry.value ?? ''}`;
		const selected = currentKey === itemKey;

		menuItems.push(
			<li
				key={`${itemKey}-${index}`}
				className={`modula_menu__item${
					selected ? ' modula_menu__item--current' : ''
				}`}
			>
				<span
					data-filter={String(entry.value || entry.label)}
					className={`modula_menu__link${
						selected ? ' selected' : ''
					}`}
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
				</span>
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
			<ul className="modula_menu__list" role="list">
				{menuItems}
			</ul>
		</div>
	);
}
