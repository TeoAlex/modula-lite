import {
	COLLAPSIBLE_CHILDREN_BY_PARENT_GROUPED_PATH,
	getCollapsibleParentPathForChild,
} from '../../../data/editorFieldHierarchy';

export function patchCollapsibleHierarchyMeta(field) {
	const path = field.groupedPath || '';
	const kids = COLLAPSIBLE_CHILDREN_BY_PARENT_GROUPED_PATH[path];
	if (kids) {
		return {
			...field,
			editorUi: {
				...field.editorUi,
				collapsibleChildKeys: kids,
			},
		};
	}
	const parentPath = getCollapsibleParentPathForChild(path);
	if (parentPath) {
		return {
			...field,
			editorUi: {
				...field.editorUi,
				collapsibleChildOf: parentPath,
			},
		};
	}
	return field;
}
