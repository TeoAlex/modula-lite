/**
 * Modula Gallery - FilterBar
 * Filter links styled via gallery chrome CSS + GalleryDynamicStyle color settings.
 * When dropdown mode is on, renders a native `<select>` of filter terms.
 *
 * @package
 */

import { useCallback, useMemo } from '@wordpress/element';
import { useSelector } from 'react-redux';
import { useGalleryActions } from '../hooks/useGalleryActions';
import {
	buildFilterBarContainerClasses,
	buildFilterSelectOptions,
	FILTER_SELECT_ALL_VALUE,
	normalizeFilterBarEntry,
	resolveFilterSelectValue,
} from '../utils/filterBarModel';

/**
 * Filter links styled via gallery chrome CSS + GalleryDynamicStyle color settings.
 */
export default function FilterBar() {
	const { availableFilters, activeFilters } = useSelector(
		(state) => state.filtering
	);
	const config = useSelector((state) => state.gallery.config || {});
	const settings = useSelector((state) => state.gallery.settings || {});
	const filtersSettings = settings.filters || {};
	const { applyFilter, removeFilter, clearFilters } = useGalleryActions();

	const containerClass = buildFilterBarContainerClasses();

	const useDropdown = !!(
		config.dropdownFilters ||
		(config.enableMobileDropdownFilters &&
			typeof window !== 'undefined' &&
			window.matchMedia('(max-width: 782px)').matches)
	);

	const hideAllFilter = !!(
		filtersSettings.hideAllFilter ?? config.hideAllFilter
	);
	const allLabel =
		(typeof filtersSettings.allFilterLabel === 'string' &&
		filtersSettings.allFilterLabel.trim() !== ''
			? filtersSettings.allFilterLabel.trim()
			: null) ||
		(typeof config.allFilterLabel === 'string' &&
		config.allFilterLabel.trim() !== ''
			? config.allFilterLabel.trim()
			: 'All');

	const defaultActive = useMemo(() => {
		const raw =
			filtersSettings.defaultActiveFilter ||
			config.defaultActiveFilter ||
			'All';
		return typeof raw === 'string' ? raw.trim() : 'All';
	}, [filtersSettings.defaultActiveFilter, config.defaultActiveFilter]);

	const isFilterActive = useCallback(
		(key, value) =>
			activeFilters.some(
				(f) =>
					f.key === key && (value === undefined || f.value === value)
			),
		[activeFilters]
	);

	const isAllActive =
		activeFilters.length === 0 &&
		(defaultActive === '' ||
			defaultActive.toLowerCase() === 'all' ||
			!hideAllFilter);

	const handleFilterClick = useCallback(
		(event, key, value) => {
			event.preventDefault();
			if (key === 'all') {
				clearFilters();
				return;
			}
			if (isFilterActive(key, value)) {
				removeFilter(key);
				return;
			}
			clearFilters();
			applyFilter(key, value);
		},
		[applyFilter, clearFilters, isFilterActive, removeFilter]
	);

	const selectOptions = useMemo(
		() =>
			buildFilterSelectOptions({
				availableFilters,
				hideAllFilter,
				allLabel,
			}),
		[availableFilters, hideAllFilter, allLabel]
	);

	const selectValue = useMemo(
		() =>
			resolveFilterSelectValue({
				options: selectOptions,
				activeFilters,
				defaultActive,
				hideAllFilter,
			}),
		[selectOptions, activeFilters, defaultActive, hideAllFilter]
	);

	const handleSelectChange = useCallback(
		(event) => {
			const next = event.target.value;
			if (next === FILTER_SELECT_ALL_VALUE) {
				clearFilters();
				return;
			}
			const opt = selectOptions.find((o) => o.value === next);
			if (!opt || opt.key === undefined) {
				return;
			}
			clearFilters();
			applyFilter(opt.key, opt.filterValue);
		},
		[applyFilter, clearFilters, selectOptions]
	);

	if (!availableFilters?.length) {
		return null;
	}

	if (useDropdown) {
		return (
			<div
				className={`${containerClass} filters--dropdown`}
				role="group"
				aria-label="Gallery filters"
			>
				<select
					className="filters__select"
					value={selectValue}
					onChange={handleSelectChange}
					aria-label="Gallery filters"
				>
					{selectOptions.map((opt) => (
						<option key={opt.value} value={opt.value}>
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
					isAllActive ? ' modula_menu__item--current' : ''
				}`}
			>
				<a
					href="#"
					data-filter="all"
					className={`modula_menu__link${
						isAllActive ? ' selected' : ''
					}`}
					onClick={(event) => handleFilterClick(event, 'all')}
					aria-current={isAllActive ? 'true' : undefined}
				>
					{allLabel}
				</a>
			</li>
		);
	}

	availableFilters.forEach((filter, index) => {
		const entry = normalizeFilterBarEntry(filter, index);
		const active = isFilterActive(entry.key, entry.value);
		const isDefault =
			defaultActive &&
			defaultActive.toLowerCase() !== 'all' &&
			String(entry.value || entry.label || '')
				.toLowerCase()
				.includes(defaultActive.toLowerCase());

		menuItems.push(
			<li
				key={`${entry.key}-${entry.value || ''}-${index}`}
				className={`modula_menu__item${
					active || isDefault ? ' modula_menu__item--current' : ''
				}`}
			>
				<a
					href={`#jtg-filter-${encodeURIComponent(String(entry.value || entry.label))}`}
					data-filter={String(entry.value || entry.label)}
					className={`modula_menu__link${
						active || isDefault ? ' selected' : ''
					}`}
					onClick={(event) =>
						handleFilterClick(event, entry.key, entry.value)
					}
					aria-current={active || isDefault ? 'true' : undefined}
				>
					{entry.label}
				</a>
			</li>
		);
	});

	return (
		<div
			className={containerClass}
			role="group"
			aria-label="Gallery filters"
		>
			<ul className="modula_menu__list" role="list">
				{menuItems}
			</ul>
		</div>
	);
}
