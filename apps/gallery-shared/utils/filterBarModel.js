/**
 * Filter bar settings + layout helpers.
 *
 * @package
 */

/** Select option value for the aggregate “All” filter. */
export const FILTER_SELECT_ALL_VALUE = '__modula_filter_all__';

/**
 * @param {Object} settings Grouped v2 settings.
 * @return {{ enabled: boolean, type: string, activeFilters: Array, availableFilters: Array }}
 */
export function buildFilteringFromSettings(settings) {
	const fg = settings?.filters || {};
	const names = Array.isArray(fg.filters) ? fg.filters : [];
	/** @type {Array<{ key: string, label: string, value: string }>} */
	const availableFilters = [];

	names.forEach((name) => {
		const trimmed =
			typeof name === 'string' ? name.trim() : String(name ?? '').trim();
		if (!trimmed) {
			return;
		}
		availableFilters.push({
			key: 'category',
			label: trimmed,
			value: trimmed,
		});
	});

	return {
		enabled: availableFilters.length > 0,
		type: 'client',
		activeFilters: [],
		availableFilters,
	};
}

/**
 * Normalize a filter entry from Redux / settings into key/label/value.
 *
 * @param {Object} filter
 * @param {number} index
 * @return {{ key: string, label: string, value: string, optionValue: string }}
 */
export function normalizeFilterBarEntry(filter, index = 0) {
	const key = filter?.key ?? filter?.slug ?? filter?.id ?? 'category';
	const label = filter?.label ?? filter?.name ?? key;
	const value = filter?.value ?? filter?.slug ?? label;
	return {
		key: String(key),
		label: String(label),
		value: value === undefined || value === null ? '' : String(value),
		optionValue: `f:${index}`,
	};
}

/**
 * Options for a native filter `<select>` (All + each available filter).
 *
 * @param {Object}   args
 * @param {Array}    args.availableFilters
 * @param {boolean}  args.hideAllFilter
 * @param {string}   args.allLabel
 * @return {Array<{ value: string, label: string, key?: string, filterValue?: string }>}
 */
export function buildFilterSelectOptions({
	availableFilters,
	hideAllFilter,
	allLabel,
}) {
	/** @type {Array<{ value: string, label: string, key?: string, filterValue?: string }>} */
	const options = [];
	if (!hideAllFilter) {
		options.push({
			value: FILTER_SELECT_ALL_VALUE,
			label: allLabel || 'All',
		});
	}
	(availableFilters || []).forEach((filter, index) => {
		const entry = normalizeFilterBarEntry(filter, index);
		options.push({
			value: entry.optionValue,
			label: entry.label,
			key: entry.key,
			filterValue: entry.value,
		});
	});
	return options;
}

/**
 * Resolve the current `<select>` value from active filters / default.
 *
 * @param {Object}   args
 * @param {Array}    args.options           From {@link buildFilterSelectOptions}
 * @param {Array}    args.activeFilters
 * @param {string}   args.defaultActive
 * @param {boolean}  args.hideAllFilter
 * @return {string}
 */
export function resolveFilterSelectValue({
	options,
	activeFilters,
	defaultActive,
	hideAllFilter,
}) {
	const list = Array.isArray(options) ? options : [];
	const active = Array.isArray(activeFilters) ? activeFilters : [];
	if (active.length > 0) {
		const current = active[0];
		const match = list.find(
			(opt) =>
				opt.value !== FILTER_SELECT_ALL_VALUE &&
				opt.key === current.key &&
				(current.value === undefined ||
					String(opt.filterValue) === String(current.value))
		);
		if (match) {
			return match.value;
		}
	}

	const def =
		typeof defaultActive === 'string' ? defaultActive.trim() : 'All';
	if (def && def.toLowerCase() !== 'all') {
		const byName = list.find(
			(opt) =>
				opt.value !== FILTER_SELECT_ALL_VALUE &&
				String(opt.filterValue || opt.label || '')
					.toLowerCase()
					.includes(def.toLowerCase())
		);
		if (byName) {
			return byName.value;
		}
	}

	if (!hideAllFilter) {
		const allOpt = list.find(
			(opt) => opt.value === FILTER_SELECT_ALL_VALUE
		);
		if (allOpt) {
			return FILTER_SELECT_ALL_VALUE;
		}
	}
	return list[0]?.value ?? FILTER_SELECT_ALL_VALUE;
}

/**
 * @param {Object} config
 * @param {Object} settings
 * @return {string}
 */
export function resolveFilterPositioning(config, settings) {
	const raw =
		settings?.filters?.filterPositioning ||
		config?.filterPositioning ||
		config?.filterPosition ||
		'top';
	return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : 'top';
}

/**
 * @return {string}
 */
export function buildFilterBarContainerClasses() {
	return 'filters';
}

/**
 * @param {string} filterPositioning
 * @return {{ before: boolean, after: boolean }}
 */
export function resolveFilterBarPlacements(filterPositioning) {
	const pos = filterPositioning || 'top';
	return {
		before: ['top', 'top_bottom', 'left', 'left_right'].includes(pos),
		after: ['bottom', 'top_bottom', 'right', 'left_right'].includes(pos),
	};
}

const FILTER_LAYOUT_SHELL_CLASS = {
	top: 'modula-gallery-filter-layout--top',
	bottom: 'modula-gallery-filter-layout--bottom',
	left: 'modula-gallery-filter-layout--left',
	right: 'modula-gallery-filter-layout--right',
	top_bottom: 'modula-gallery-filter-layout--top-bottom',
	left_right: 'modula-gallery-filter-layout--left-right',
};

/**
 * Shell around filter bars + layout (modern stack; no legacy root float classes).
 *
 * @param {string}  filterPositioning
 * @param {boolean} filtersEnabled
 * @return {string}
 */
export function resolveFilterLayoutShellClass(
	filterPositioning,
	filtersEnabled
) {
	if (!filtersEnabled) {
		return 'modula-gallery-filter-layout';
	}
	const pos = filterPositioning || 'top';
	const modifier =
		FILTER_LAYOUT_SHELL_CLASS[pos] || FILTER_LAYOUT_SHELL_CLASS.top;
	return `modula-gallery-filter-layout ${modifier}`;
}
