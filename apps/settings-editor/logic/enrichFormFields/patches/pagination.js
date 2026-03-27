import { __ } from '@wordpress/i18n';

/** @type {Record<string, string>} */
const PAGINATION_EDITOR_LABELS = {
	'pagination.enablePagination': __('Pagination', 'modula-best-grid-gallery'),
	'pagination.enableInfiniteScroll': __(
		'Infinite scroll',
		'modula-best-grid-gallery'
	),
	'pagination.enableLoadMore': __('Load more', 'modula-best-grid-gallery'),
};

export function patchPaginationFields(field) {
	const path = field.groupedPath || '';
	if (path === 'pagination.maxImagesCount') {
		return {
			...field,
			editorLabel: __('Desktop', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'pagination.maxImagesCountMobile') {
		return {
			...field,
			editorLabel: __('Mobile', 'modula-best-grid-gallery'),
		};
	}
	if (path === 'pagination.paginationPosition') {
		const opt = field.control?.options || [
			'left',
			'center',
			'right',
		];
		const optionLabels = {
			left: __('Left', 'modula-best-grid-gallery'),
			center: __('Center', 'modula-best-grid-gallery'),
			right: __('Right', 'modula-best-grid-gallery'),
		};
		const merged = {};
		for (const k of opt) {
			merged[k] = optionLabels[k] ?? k;
		}
		return {
			...field,
			editorLabel: __(
				'Pagination position',
				'modula-best-grid-gallery'
			),
			control: {
				...field.control,
				kind: 'select',
				options: opt,
				optionLabels: merged,
			},
		};
	}
	const label = PAGINATION_EDITOR_LABELS[path];
	if (label) {
		return {
			...field,
			editorLabel: label,
		};
	}
	return field;
}
