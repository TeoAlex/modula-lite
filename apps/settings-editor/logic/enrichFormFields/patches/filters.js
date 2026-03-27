import { __ } from '@wordpress/i18n';

const FILTER_STYLE_LABELS = {
	default: __('Default style', 'modula-best-grid-gallery'),
	antonio: __('Antonio', 'modula-best-grid-gallery'),
	ariel: __('Ariel', 'modula-best-grid-gallery'),
	caliban: __('Caliban', 'modula-best-grid-gallery'),
	ceres: __('Ceres', 'modula-best-grid-gallery'),
	cordelia: __('Cordelia', 'modula-best-grid-gallery'),
	ferdinand: __('Ferdinand', 'modula-best-grid-gallery'),
	francisco: __('Francisco', 'modula-best-grid-gallery'),
	horatio: __('Horatio', 'modula-best-grid-gallery'),
	invulner: __('Invulner', 'modula-best-grid-gallery'),
	iris: __('Iris', 'modula-best-grid-gallery'),
	juno: __('Juno', 'modula-best-grid-gallery'),
	luce: __('Luce', 'modula-best-grid-gallery'),
	maria: __('Maria', 'modula-best-grid-gallery'),
	miranda: __('Miranda', 'modula-best-grid-gallery'),
	prospero: __('Prospero', 'modula-best-grid-gallery'),
	sebastian: __('Sebastian', 'modula-best-grid-gallery'),
	shylock: __('Shylock', 'modula-best-grid-gallery'),
	stephano: __('Stephano', 'modula-best-grid-gallery'),
	tantalid: __('Tantalid', 'modula-best-grid-gallery'),
	trinculo: __('Trinculo', 'modula-best-grid-gallery'),
	valentine: __('Valentine', 'modula-best-grid-gallery'),
	viola: __('Viola', 'modula-best-grid-gallery'),
};

/** @type {Record<string, string>} */
const FILTER_POSITION_LABELS = {
	top: __('Top', 'modula-best-grid-gallery'),
	bottom: __('Bottom', 'modula-best-grid-gallery'),
	left: __('Left', 'modula-best-grid-gallery'),
	right: __('Right', 'modula-best-grid-gallery'),
	top_bottom: __('Top & Bottom', 'modula-best-grid-gallery'),
	left_right: __('Left & Right', 'modula-best-grid-gallery'),
};

/** @type {Record<string, string>} */
const FILTER_TEXT_ALIGN_LABELS = {
	none: __('Inherit', 'modula-best-grid-gallery'),
	left: __('Left', 'modula-best-grid-gallery'),
	center: __('Center', 'modula-best-grid-gallery'),
	right: __('Right', 'modula-best-grid-gallery'),
};

/**
 * Filters tab (Pro): human labels for selects; filter list description comes from schema.
 *
 * @param {Object} field Raw form-schema field.
 * @return {Object} Patched field or the original when unchanged.
 */
export function patchFiltersFields(field) {
	const path = field.groupedPath || '';
	if (path === 'filters.filters') {
		return {
			...field,
			editorLabel: __('Filters', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.dropdownFilters') {
		return {
			...field,
			editorLabel: __('Use dropdown for filters', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.filterClick') {
		return {
			...field,
			editorLabel: __('Reload page on filter click', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.hideAllFilter') {
		return {
			...field,
			editorLabel: __('Hide "All" filter', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.allFilterLabel') {
		return {
			...field,
			editorLabel: __('Text for "All" filter', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.filterStyle') {
		const opt = field.control?.options || [];
		const optionLabels = {};
		for (const k of opt) {
			optionLabels[k] = FILTER_STYLE_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Filter link style', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				optionLabels,
			},
		};
	}
	if (path === 'filters.filterLinkColor') {
		return {
			...field,
			editorLabel: __('Filter link color', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.filterLinkHoverColor') {
		return {
			...field,
			editorLabel: __('Filter link hover color', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.defaultActiveFilter') {
		return {
			...field,
			editorLabel: __('Default active filter', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.filterPositioning') {
		const opt = field.control?.options || [];
		const optionLabels = {};
		for (const k of opt) {
			optionLabels[k] = FILTER_POSITION_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Filter positioning', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				optionLabels,
			},
		};
	}
	if (path === 'filters.filterTextAlignment') {
		const opt = field.control?.options || [];
		const optionLabels = {};
		for (const k of opt) {
			optionLabels[k] = FILTER_TEXT_ALIGN_LABELS[k] ?? k;
		}
		return {
			...field,
			editorLabel: __('Filters text align', 'modula-best-grid-gallery'),
			control: {
				...field.control,
				optionLabels,
			},
		};
	}
	if (path === 'filters.enableCollapsibleFilters') {
		return {
			...field,
			editorLabel: __('Collapsible filters on mobile', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.collapsibleActionText') {
		return {
			...field,
			editorLabel: __('Collapsible button label', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'filters.enableMobileDropdownFilters') {
		return {
			...field,
			editorLabel: __('Use dropdown filters on mobile', 'modula-best-grid-gallery'),
		};
	}
	return field;
}
