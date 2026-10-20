/**
 * How the settings panel lays out a field's row, per control kind, as the
 * canvas draws it (`HE_ROW` / `HE_ROWCOL` in the design file):
 *
 * - `row`: label left, control right, on one 52px line (toggle, select,
 *   colour, short text);
 * - `slider`: label, device switch and value box on one line, the slider
 *   under them (range and per-device values);
 * - `column`: label above a control that needs the panel's width
 *   (segmented, text areas, lists, pickers).
 *
 * Hub rows, section rows and per-device rows all read this one table, so
 * every category changes together.
 *
 * @typedef {'row'|'slider'|'column'} FieldRowLayout
 */

/** @type {Record<string, FieldRowLayout>} */
export const FIELD_ROW_LAYOUTS = {
	toggle: 'row',
	toggleWithNested: 'row',
	text: 'row',
	metadataFiltersAutocomplete: 'column',
	number: 'row',
	actionButton: 'column',
	range: 'slider',
	proofingSelectionRange: 'slider',
	select: 'row',
	licenseImageSelect: 'column',
	segmentedEnum: 'column',
	positionGrid: 'row',
	watermarkApplyScope: 'column',
	placeholderPattern: 'column',
	templateLayoutSelect: 'row',
	defaultActiveFilterSelect: 'row',
	textarea: 'column',
	customCssTextarea: 'column',
	passwordWithStrength: 'column',
	color: 'row',
	parallaxOverlayColor: 'row',
	tuple3: 'slider',
	dimensions: 'column',
	filterNameList: 'column',
	mediaAttachment: 'column',
	mediaUrl: 'column',
	stringList: 'column',
	object: 'column',
};

/**
 * A per-device row (one setting per device, `editorUi.row`) is the canvas's
 * `dev` row whatever its kind: title, device switch and value on one line.
 *
 * @type {FieldRowLayout}
 */
export const DEVICE_ROW_LAYOUT = 'slider';

/**
 * @param {Object|null|undefined} field Form schema field.
 * @return {FieldRowLayout} The row layout; a kind the table does not know is a column.
 */
export function fieldRowLayout(field) {
	const kind = field?.control?.kind;

	return typeof kind === 'string' &&
		Object.prototype.hasOwnProperty.call(FIELD_ROW_LAYOUTS, kind)
		? FIELD_ROW_LAYOUTS[kind]
		: 'column';
}
