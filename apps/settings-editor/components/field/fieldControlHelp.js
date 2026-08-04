/**
 * @param {Object} field Form schema field
 * @return {string|undefined} Row help from `editorDescription` or `schema.description`.
 */
export function getFieldControlHelp(field) {
	if (field.editorUi?.suppressFieldControlHelp === true) {
		return undefined;
	}
	if (
		typeof field.editorDescription === 'string' &&
		field.editorDescription.trim() !== ''
	) {
		return field.editorDescription;
	}
	if (typeof field.schema?.description === 'string') {
		return field.schema.description;
	}
	return undefined;
}
